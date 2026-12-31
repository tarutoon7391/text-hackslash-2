// アプリ全体の画面フロー管理
// ロビー（ダンジョンタブ）→ 階の演出 → 戦闘 → 勝ったら自動で次の階へ（階の演出 → 次の敵）
// 途中でやめる時は戦闘中の「逃げる」。倒した分のごほうびは、倒した時に受け取り済み
// 経験値・ドロップ・仲間になるかどうかは、戦闘画面のテキストでそのまま伝える（結果画面は無い）
// ダンジョンタブは出発に関わる最低限だけ。職業の選択と装備は「装備」タブ、仲間は「仲間」タブ
// 敗北・逃走は常にロビーへ戻る（GDD 14番）
// 画面全体は「メイン領域＋フッターナビ」の縦シェル構造。フッターは拠点（ロビー・装備）のみ表示
// 出発武器は装備スロット（EquipmentScreenで付け替え）から取る。武器入手はインベントリ経由のみ
// 用語辞典はオーバーレイとして重ねるので、どの画面の状態も失われない
// 成長：敵を倒すと職業に経験値／ドロップは素材（欠片）メイン／装備は合成で+値を上げる
// 素材（強化の欠片・スキルの書）は、装備と同じボックスの中に重ねて入っていて、合成の時にボックスから選んで使う
// 所持品・装備・素材・職業レベル・チェックポイントは端末内に自動保存される（saveStorage）
// アカウント（任意）：登録・ログインすると、端末内のセーブがアカウントにも自動保存され、ほかの端末で続きから遊べる
import { useEffect, useMemo, useRef, useState } from 'react'
import SetupScreen from './components/SetupScreen.jsx'
import BattleScreen from './components/BattleScreen.jsx'
import GlossaryDictionary from './pages/GlossaryDictionary.jsx'
import EquipmentScreen from './pages/EquipmentScreen.jsx'
import MonsterScreen from './pages/MonsterScreen.jsx'
import BestiaryScreen from './pages/BestiaryScreen.jsx'
import ProfileScreen from './pages/ProfileScreen.jsx'
import RankingScreen from './pages/RankingScreen.jsx'
import FriendScreen from './pages/FriendScreen.jsx'
import AccountScreen, { SaveConflictDialog } from './pages/AccountScreen.jsx'
import FooterNav from './components/common/FooterNav.jsx'
import { createBattle } from './systems/battleEngine.js'
import { useDungeonState, isBossFloor } from './systems/dungeonState.js'
import { useInventoryState } from './systems/inventoryState.js'
import { useEquipmentState } from './systems/equipmentState.js'
import { equippedGear } from './systems/heroLook.js'
import { useProgressState, enemyExpFor } from './systems/progressState.js'
import { useMonsterState, createMonsterFromEnemy, rollJoin, buildAllyForBattle } from './systems/monsterState.js'
import { usePersistentState } from './systems/saveStorage.js'
import { useAccount } from './systems/accountState.js'
import { useBestiaryState, speciesIdOf, getBestiaryEntry } from './systems/bestiaryState.js'
import { useProfileIcon, buildIconOptions } from './systems/profileIcon.js'
import { useProfileComment } from './systems/profileComment.js'
import { buildPlayerStats } from './systems/playerStats.js'
import { generateEnemy, enemyTier, variantOf } from './systems/enemyGenerator.js'
import { generateDrops } from './systems/lootSystem.js'
import { buildWinLines } from './systems/battleReport.js'
import { createStarterEquipment } from './data/starterEquipment.js'
import { JOBS } from './data/jobs.js'

export default function App() {
  const [screen, setScreen] = useState('lobby') // lobby | equipment | monsters | bestiary | account | ranking | friends | battle
  const [battle, setBattle] = useState(null)
  // 今の戦闘の始まり方：key（戦闘ごとに画面を作り直す目印）と scene（戦う前の演出。'enter'＝入った時／'next'＝次の階）
  const [encounter, setEncounter] = useState({ key: 0, scene: 'enter' })
  // 職業はロビーと装備管理画面で共有する（武器スロットの装備可否チェックに使う）
  const [jobId, setJobId] = usePersistentState('jobId', 'swordsman', (saved) => (JOBS[saved] ? saved : 'swordsman'))
  // 最後にごほうびを受け取った戦闘の目印（同じ戦闘で2回受け取らないため）
  const rewardedLogRef = useRef(null)
  // 探索中の残りHP（階をまたいで持ち越す）。null＝満タン（ロビーから出発した直後）
  // ロビーに戻ると全回復する。MPは今まで通り戦闘ごとに全回復
  const [runHp, setRunHp] = useState(null)
  // 探索中の仲間の残りHP（持ち越し）。null＝満タン、0＝倒れている（ロビーに戻るまで戦闘に出ない）
  const [runAllyHp, setRunAllyHp] = useState(null)
  const [homeVisit, setHomeVisit] = useState(0) // ダンジョンタブを開いた回数（開き直しの合図）
  const [showDictionary, setShowDictionary] = useState(false)
  // 開いているプロフィールの人（公開ID）。拠点のどの画面からでも、これを入れれば上に重なって開く
  const [profileId, setProfileId] = useState(null)
  // プロフィールの上でフレンドや申請が変わった回数（うしろのフレンド画面が、これを見て一覧を取り直す）
  const [friendsVersion, setFriendsVersion] = useState(0)
  const dungeon = useDungeonState()
  const inventory = useInventoryState()
  const equipment = useEquipmentState()
  const progress = useProgressState()
  const monsterBox = useMonsterState()
  // 図鑑（出会った・倒した・仲間にしたを種族ごとに記録）
  const bestiary = useBestiaryState()
  // アカウントのアイコン（選んだアイコンと、選べるようになった色違い）
  const profile = useProfileIcon()
  // 自己紹介コメント（ランキングから開くプロフィールに出る）
  const profileComment = useProfileComment()
  // 選べるアイコン：仲間にしたことのある種族（図鑑の記録）＋仲間にしたことのある色違い＋今いる仲間
  const iconOptions = useMemo(
    () => buildIconOptions({ entries: bestiary.entries, unlocks: profile.unlocks, monsters: monsterBox.monsters }),
    [bestiary.entries, profile.unlocks, monsterBox.monsters],
  )
  // 拠点（ロビー・装備・仲間・図鑑・アカウント・ランキング）にいるか。フッターを出すのも、セーブの入れ替えで画面を開き直してよいのも拠点だけ
  const atBase = screen === 'lobby' || screen === 'equipment' || screen === 'monsters' || screen === 'bestiary' || screen === 'account' || screen === 'ranking' || screen === 'friends'
  // アカウント（登録・ログイン・セーブの同期）。探索中は勝手にセーブを入れ替えない
  const account = useAccount({ canReload: atBase })
  const itemsById = useMemo(() => Object.fromEntries(inventory.items.map((it) => [it.id, it])), [inventory.items])
  // 階の演出の主人公に映す、付けている装備
  const gear = useMemo(() => equippedGear(equipment.slots, itemsById), [equipment.slots, itemsById])
  const jobLevel = progress.jobLevels[jobId]?.level || 1

  // 新規プレイ（インベントリが空の状態でアプリを開いた）なら初期装備一式を配る
  // セーブがあればインベントリは空ではないので、ここは本当の初回だけ通る
  useEffect(() => {
    if (inventory.items.length === 0) inventory.addItems(createStarterEquipment())
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 図鑑が無かった頃に仲間にした分を図鑑に登録する（今いる仲間だけ。すでに登録済みなら何も変わらない）
  useEffect(() => {
    bestiary.syncFromMonsters(monsterBox.monsters)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // アイコンを選べるようになる前に仲間にした色違いを、選べるアイコンに登録する（今いる仲間だけ。登録済みなら何も変わらない）
  useEffect(() => {
    profile.syncFromMonsters(monsterBox.monsters)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 職業選択（フェーズ3パート3）
  // 初回（まだ何も装備したことがない）：その職業の初期武器＋初期防具を自動装備
  // 転職：装備は職業ごとに覚えている。前の職業の装備をしまって、その職業で最後に着ていた装備に戻す
  //   （初めてなる職業は、防具・アクセをそのまま引き継ぐ。武器は使える時だけ引き継ぎ、使えなければ空）
  const selectJob = (id) => {
    // 同じ職業を選び直した時も呼ぶ（初めて遊ぶ時、最初から選ばれている剣士を選んでも初期装備が付くように。2回目以降は何も変わらない）
    equipment.applyJobChange({ prevJobId: jobId, jobId: id, items: inventory.items })
    setJobId(id)
  }

  // その階の敵を生成して戦闘を始める（先に階の演出が流れて、終わると敵が出てくる）
  // hp・allyHp：持ち越した残りHP（null＝満タン）／carry：前の戦闘でもらった物のテキスト。次の戦闘の最初にも残しておく
  const startFloor = ({ floor, scene, hp, allyHp, carry = [] }) => {
    const enemyDef = generateEnemy({ floor })
    bestiary.markSeen(speciesIdOf(enemyDef)) // 図鑑：出会った
    // 戦闘のたびに「今の職業レベル＋今の装備」から実ステータスを作る
    // （探索中にレベルが上がれば、次の戦闘からすぐ反映される）
    const weapon = itemsById[equipment.slots.weapon]
    const playerStats = buildPlayerStats({ jobId, level: jobLevel, slots: equipment.slots, itemsById })
    // 連れていく仲間がいて、倒れていなければ一緒に戦う
    const partner = monsterBox.partyMonster
    const ally = partner && allyHp !== 0 ? buildAllyForBattle(partner, allyHp) : null
    const next = createBattle({ jobId, weapon, enemyDef, playerStats, startHp: hp, ally })
    next.log = [...carry, ...next.log]
    setBattle(next)
    setEncounter((cur) => ({ key: cur.key + 1, scene }))
    setScreen('battle')
  }

  // ロビーから出発（武器は装備スロットのものをSetupScreen経由で受け取る）。満タンから始まる
  const depart = ({ startFloor: floor }) => {
    setRunHp(null)
    setRunAllyHp(null)
    dungeon.enterDungeon(floor)
    startFloor({ floor, scene: 'enter', hp: null, allyHp: null })
  }

  // 戦闘に勝った瞬間に、戦闘画面から1回だけ呼ばれる：経験値・ドロップなどをここで全部受け取る
  // 結果画面は出さない。何をもらったかは、戻り値の lines を戦闘画面がテキストで流す
  // 戻り値：{ lines, joinOffer（仲間にするか選んでもらうモンスター。いなければ null） }
  const receiveWin = (wonBattle) => {
    const floor = dungeon.currentFloor
    // 同じ戦闘で2回もらわないようにする（battle は作り直されるが、log は同じ配列のまま）
    if (floor == null || rewardedLogRef.current === wonBattle.log) return { lines: [], joinOffer: null }
    rewardedLogRef.current = wonBattle.log
    const defeatedEnemy = wonBattle.enemy
    const partner = monsterBox.partyMonster
    const boss = isBossFloor(floor)
    // 図鑑：倒した。その種族を初めて倒した時は「図鑑に登録した」と出す
    const defeatedId = speciesIdOf(defeatedEnemy.enemyDef)
    const firstDefeat = defeatedId != null && getBestiaryEntry(bestiary.entries, defeatedId).defeated === 0
    bestiary.markDefeated(defeatedId)
    // 倒した敵の格（雑魚／エリート／ボス）。ドロップと経験値はこの格で決まる
    const grade = enemyTier(defeatedEnemy.enemyDef ?? { isBoss: boss })
    // ドロップ：欠片は必ず、装備は雑魚だとたまに・エリートは2回に1回くらい・ボスは確定
    // スキルの書は、装備より低い確率でたまに落ちる（その階の敵の属性のスキル）
    // 色違いの雑魚（上位種・レア個体）は、ドロップと経験値が多い
    const variant = variantOf(defeatedEnemy.enemyDef)
    const { item, shards, book } = generateDrops({ floor, grade, variant })
    if (item) inventory.addItem(item)
    if (book) progress.addBook(book)
    progress.addShards(shards.tier, shards.count)
    // 経験値：今の職業に入る
    const exp = enemyExpFor({ floor, grade, variant })
    const { before, after } = progress.gainExp(jobId, exp)
    // ボス撃破で次ブロックの先頭階（次のチェックポイント）を解放
    const checkpoint = boss && !dungeon.checkpoints.includes(floor + 1) ? floor + 1 : null
    if (boss) dungeon.unlockCheckpoint(floor + 1)
    // 連れている仲間にも同じだけ経験値が入る（その戦闘で倒れていても入る）
    const allyGain = partner ? monsterBox.gainExp(partner.id, exp) : null
    // 残りHPを次の階へ持ち越す（レベルアップしても回復はしない。最大HPが増えた分だけ余裕ができる）
    // 仲間が戦闘に出ていたら、その残りHPも持ち越す（倒れていたら0）
    setRunHp(wonBattle.player.stats.hp)
    if (wonBattle.ally) setRunAllyHp(wonBattle.ally.stats.hp)
    // 倒した敵がたまに起き上がって仲間になりたそうにする（確率は敵の格で決まる。ボスは無し）。連れていくかは戦闘画面で選ぶ
    const joinOffer = rollJoin(defeatedEnemy) ? createMonsterFromEnemy(defeatedEnemy) : null
    const boxFull = monsterBox.isFull
    return {
      lines: buildWinLines({
        jobName: JOBS[jobId].name, exp, levelBefore: before.level, levelAfter: after.level,
        ally: allyGain && { name: partner.name, levelBefore: allyGain.before.level, levelAfter: allyGain.after.level },
        shards, item, book, variant, bestiaryNew: firstDefeat ? { name: defeatedEnemy.name } : null, checkpoint, joinOffer, boxFull,
      }),
      joinOffer: boxFull ? null : joinOffer,
    }
  }

  // 起き上がった敵を仲間に加える（戦闘画面で「仲間にする」を選んだ時）
  const acceptJoin = (monster) => {
    if (!monsterBox.addMonster(monster)) return
    bestiary.markRecruited(speciesIdOf(monster)) // 図鑑：仲間にした
    profile.unlockFromMonster(monster) // アイコン：色違いなら、その色が選べるようになる
  }

  // 勝ったあと、次の階へ（戦闘画面が、テキストを流し終わったら自動で呼ぶ）
  const nextFloor = () => {
    if (!battle || dungeon.currentFloor == null) return
    const floor = dungeon.currentFloor + 1
    const carry = [...battle.log.slice(battle.winLogStart ?? battle.log.length), { turn: battle.turn, text: `${floor}階へ進んだ`, kind: 'system' }]
    dungeon.advanceFloor()
    startFloor({ floor, scene: 'next', hp: runHp, allyHp: runAllyHp, carry })
  }

  // ロビーへ帰還（敗北・逃走。特定階への自動帰還はしない）
  const toLobby = () => {
    setBattle(null)
    dungeon.leaveDungeon()
    setScreen('lobby')
  }

  // フッターナビからの画面切り替え（フッターは拠点でしか出ない）
  const navigate = (tab) => {
    if (tab === 'dictionary') {
      setShowDictionary(true)
      return
    }
    setShowDictionary(false)
    setProfileId(null)
    if (tab === 'home') setHomeVisit((n) => n + 1)
    setScreen(tab === 'home' ? 'lobby' : tab === 'monsters' ? 'monsters' : tab === 'bestiary' ? 'bestiary' : 'equipment')
  }

  // フッターは拠点（ロビー・装備・仲間・図鑑・アカウント）にいる時だけ表示する
  // ダンジョンに潜っている間（戦闘）は出さない：
  // 戦闘が終わっても下部が切り替わらず、探索中に装備タブへ飛んで探索が終わってしまう事故も防ぐ
  const showFooter = atBase
  const activeTab = showDictionary ? 'dictionary'
    : screen === 'equipment' ? 'equipment' : screen === 'monsters' ? 'monsters' : screen === 'bestiary' ? 'bestiary' : 'home'

  return (
    <div className="app-shell">
      <div className="app-main">
        {screen === 'lobby' && (
          <SetupScreen
            key={homeVisit} // 下の「ダンジョン」を押すたびに開き直す（辞典から戻った時も、塔の一番上・一番深い階から始まる）
            onDepart={depart}
            checkpoints={dungeon.checkpoints}
            items={inventory.items}
            equipment={equipment}
            jobId={jobId}
            jobLevels={progress.jobLevels}
            onSelectJob={selectJob}
            account={account}
            profileIcon={profile.icon}
            onOpenAccount={() => setScreen('account')}
            partner={monsterBox.partyMonster}
          />
        )}
        {/* ランキング：入口（ダンジョンタブのボタン）はいったん外してある。また足す時は setScreen('ranking') を呼ぶボタンを置く */}
        {screen === 'ranking' && (
          <RankingScreen
            account={account}
            deepestFloor={dungeon.deepestFloor}
            jobLevels={progress.jobLevels}
            profileIcon={profile.icon}
            onBack={() => setScreen('lobby')}
            onOpenAccount={() => setScreen('account')}
            onOpenProfile={setProfileId}
          />
        )}
        {screen === 'account' && (
          <AccountScreen
            account={account}
            onBack={() => setScreen('lobby')}
            profileIcon={profile.icon}
            iconOptions={iconOptions}
            onSelectIcon={profile.selectIcon}
            comment={profileComment.comment}
            onSaveComment={profileComment.saveComment}
            onOpenFriends={() => setScreen('friends')}
          />
        )}
        {/* フレンド：入口はアカウント画面。行を押すとプロフィールが重なって開き、「ランキングから探す」でランキングへ行ける */}
        {screen === 'friends' && (
          <FriendScreen
            account={account}
            version={friendsVersion}
            onBack={() => setScreen('account')}
            onOpenAccount={() => setScreen('account')}
            onOpenRanking={() => setScreen('ranking')}
            onOpenProfile={setProfileId}
          />
        )}
        {screen === 'equipment' && (
          <EquipmentScreen
            jobId={jobId}
            jobLevel={jobLevel}
            jobLevels={progress.jobLevels}
            onSelectJob={selectJob}
            items={inventory.items}
            equipment={equipment}
            shards={progress.shards}
            onSpendShards={progress.spendShards}
            books={progress.books}
            onSpendBooks={progress.spendBooks}
            onRemoveItems={inventory.removeItems}
            onUpdateItem={inventory.updateItem}
            onOpenDictionary={() => setShowDictionary(true)}
            dictionaryOpen={showDictionary}
          />
        )}
        {screen === 'monsters' && (
          <MonsterScreen
            monsters={monsterBox.monsters}
            partyId={monsterBox.partyId}
            onToggleParty={monsterBox.toggleParty}
            onRelease={monsterBox.releaseMonster}
          />
        )}
        {screen === 'bestiary' && (
          <BestiaryScreen entries={bestiary.entries} />
        )}
        {screen === 'battle' && battle && (
          <BattleScreen
            key={encounter.key}
            battle={battle}
            setBattle={setBattle}
            floor={dungeon.currentFloor}
            scene={encounter.scene}
            jobId={jobId}
            partner={battle.ally ? monsterBox.partyMonster : null}
            gear={gear}
            paused={showDictionary}
            onWin={receiveWin}
            onJoin={acceptJoin}
            onNext={nextFloor}
            onLobby={toLobby}
            onOpenDictionary={() => setShowDictionary(true)}
          />
        )}
        {/* 人のプロフィール（今の画面に重ねる。閉じれば元の画面にそのまま復帰） */}
        {atBase && profileId && (
          <ProfileScreen
            key={profileId} id={profileId} onBack={() => setProfileId(null)}
            onEdit={() => { setProfileId(null); setScreen('account') }} onOpenDictionary={() => setShowDictionary(true)}
            onFriendsChanged={() => setFriendsVersion((n) => n + 1)}
          />
        )}
        {/* 用語辞典（メイン領域内の最前面オーバーレイ。閉じれば元の画面にそのまま復帰）。戻るボタンは、下のタブが無い時（戦闘中）だけ */}
        {showDictionary && <GlossaryDictionary onBack={showFooter ? null : () => setShowDictionary(false)} />}
        {/* アカウントのセーブと端末のセーブが食い違った時の選択（拠点にいる時だけ出す） */}
        {atBase && <SaveConflictDialog account={account} />}
      </div>
      {showFooter && <FooterNav current={activeTab} onNavigate={navigate} />}
    </div>
  )
}
