// 合成（ポップアップの中身）。装備の変更と同じ形：上半分に「今 → 合成後」、下半分にボックス（素材にできる物の一覧）
// 上半分と合成のボタンは止まったままで、下半分だけがスクロールする
// ベース装備に素材を合成して強くする。素材はボックスの中から選ぶ（専用の欄は無い）：
//   - 強化の欠片（重ねて持てる。押すと個数を選ぶ。深い階のものほど経験値が多い）
//   - スキルの書（重ねて持てる。押すと冊数を選ぶ。武器だけ。書のスキルを覚える／同じスキルなら+値のチャンス）
//   - 他の装備（＝親。同じ部位のみ。短く押すと選ぶ）。親が持つスキル／エンチャントはベースの枠に入る範囲で
//     好きなだけ選んで引き継げる
// 合成すると、使った欠片・書と親にした装備は消える。
// 実際の計算は純関数（fusionSystem.js）に任せ、ここは選択UIとプレビューだけを持つ
import { useMemo, useState } from 'react'
import { RARITIES } from '../../data/rarities.js'
import { WEAPON_TYPES } from '../../data/weaponTypes.js'
import { ALL_SKILLS_BY_ID } from '../../data/skills_elemental.js'
import { PROGRESSION_CONFIG } from '../../data/progressionConfig.js'
import {
  addPlusExp, expToNextPlus, shardExp, equipMaterialExp,
  skillSlotCount, enchantSlotCount, buildSkillPool, buildEnchantPool,
  validateSkillSelection, validateEnchantSelection, validateBookUse,
  skillPlusChance, countSkillDuplicates,
} from '../../systems/fusionSystem.js'
import { listMaterials, shardsForNextPlus } from '../../systems/materials.js'
import { previewSkillBook } from '../../systems/skillBook.js'
import { getItemStats } from '../../systems/playerStats.js'
import EquipCell, { displayName } from './EquipCell.jsx'
import MaterialCell from './MaterialCell.jsx'
import CountPicker from './CountPicker.jsx'

const STATS = [['atk', 'ATK'], ['def', 'DEF'], ['hp', 'HP'], ['mp', 'MP']]
const SHARD_NAME = PROGRESSION_CONFIG.material.shardName

// onOpenDetail：装備の中身を見る。longPress(長押し, 短く押した)：マスに付ける操作（渡さなければ短く押すだけ）
// usedText(装備ID)：その装備をほかで使っている所（ほかの職業の装備・セット）の文。使っていなければ空文字
// usedMark(装備ID)：その時にマスへ付ける印（他・S）。使っていなければ null
// shards：持っている欠片 {ランク: 個数}／books：持っているスキルの書 {スキルID: 冊数}
// initialPicking：最初から個数を選ぶポップアップを開いておく素材のkey（描画テスト用）
export default function FusionScreen({
  base, candidates, shards, books = {}, jobLevel, onConfirm, onOpenDetail = () => {}, initialPicking = null,
  longPress = (onLong, onShort) => ({ onClick: onShort }),
  usedText = () => '',
  usedMark = () => null,
}) {
  const [parentIds, setParentIds] = useState([])
  const [shardUse, setShardUse] = useState({})            // {ランク: 使う個数}
  const [bookUse, setBookUse] = useState({})              // {スキルID: 使う冊数}
  const [picking, setPicking] = useState(initialPicking)  // 個数を選んでいる途中の素材のkey（null＝選んでいない）
  const [keepSkills, setKeepSkills] = useState(() => buildSkillPool(base, []).map((e) => e.key))
  const [keepEnchants, setKeepEnchants] = useState(() => buildEnchantPool(base, []).map((e) => e.key))
  const [confirming, setConfirming] = useState(false)
  const [notice, setNotice] = useState(null)

  const parents = useMemo(() => candidates.filter((c) => parentIds.includes(c.id)), [candidates, parentIds])
  const skillPool = useMemo(() => buildSkillPool(base, parents, bookUse), [base, parents, bookUse])
  // ボックスに並べる素材：欠片と、武器がベースの時はスキルの書
  const materials = listMaterials({ shards, books, kinds: base.slot === 'weapon' ? ['shard', 'book'] : ['shard'] })
  const enchantPool = useMemo(() => buildEnchantPool(base, parents), [base, parents])
  const skillSlots = skillSlotCount(base)
  const enchantSlots = enchantSlotCount(base)

  const selectedSkills = keepSkills.map((k) => skillPool.find((e) => e.key === k)).filter(Boolean)
  const selectedEnchants = keepEnchants.map((k) => enchantPool.find((e) => e.key === k)).filter(Boolean)

  // ===== スキルの+値のチャンス（おまけ）：残すスキルと同じスキルが素材側に何個あるか =====
  const skillDupCounts = countSkillDuplicates(skillPool, selectedSkills)

  // ===== 経験値のプレビュー =====
  const usedShardCount = Object.values(shardUse).reduce((sum, n) => sum + n, 0)
  const usedBookCount = Object.values(bookUse).reduce((sum, n) => sum + n, 0)
  const gainedExp =
    Object.entries(shardUse).reduce((sum, [tier, n]) => sum + shardExp(tier) * n, 0) +
    parents.reduce((sum, p) => sum + equipMaterialExp(p), 0)
  const after = addPlusExp(base, gainedExp)
  const overCap = after.plus > jobLevel
  const hasMaterial = gainedExp > 0 || parents.length > 0 || usedBookCount > 0
  // 選んだ書が使えない組み合わせ（書のスキルを残していない等）の時は、理由を出して合成を止める
  const bookError = validateBookUse(base, bookUse, selectedSkills)
  const droppedCount = skillPool.length - selectedSkills.length + enchantPool.length - selectedEnchants.length // 残さずに消えるスキル・エンチャント
  // 親に選んだ装備のうち、ほかの職業の装備やセットに入っている物（消えると、そこの枠が空く）
  const usedParents = parents.map((p) => usedText(p.id)).filter(Boolean)

  // ===== 親装備の選択 =====
  const toggleParent = (item) => {
    setConfirming(false)
    setNotice(null)
    if (parentIds.includes(item.id)) {
      // 親から外したら、その装備由来の引き継ぎ選択も外す
      setParentIds(parentIds.filter((id) => id !== item.id))
      setKeepSkills(keepSkills.filter((k) => !k.startsWith(`${item.id}:`)))
      setKeepEnchants(keepEnchants.filter((k) => !k.startsWith(`${item.id}:`)))
      return
    }
    setParentIds([...parentIds, item.id])
    // 親に選んだ時点で、空いている枠に入る分は自動で引き継ぎ対象にする（あとで付け外しできる）
    let nextSkills = [...selectedSkills]
    for (const e of buildSkillPool(base, [item]).filter((x) => !x.fromBase)) {
      if (!validateSkillSelection(base, [...nextSkills, e])) nextSkills = [...nextSkills, e]
    }
    let nextEnchants = [...selectedEnchants]
    for (const e of buildEnchantPool(base, [item]).filter((x) => !x.fromBase)) {
      if (!validateEnchantSelection(base, [...nextEnchants, e])) nextEnchants = [...nextEnchants, e]
    }
    setKeepSkills(nextSkills.map((e) => e.key))
    setKeepEnchants(nextEnchants.map((e) => e.key))
  }

  // ===== 引き継ぎの付け外し =====
  const toggleKeep = (kind, entry) => {
    setConfirming(false)
    setNotice(null)
    const keys = kind === 'skill' ? keepSkills : keepEnchants
    const setKeys = kind === 'skill' ? setKeepSkills : setKeepEnchants
    if (keys.includes(entry.key)) {
      setKeys(keys.filter((k) => k !== entry.key))
      return
    }
    const current = kind === 'skill' ? selectedSkills : selectedEnchants
    const validate = kind === 'skill' ? validateSkillSelection : validateEnchantSelection
    const error = validate(base, [...current, entry])
    if (error) {
      setNotice(`${error}（先にどれかのチェックを外す）`)
      return
    }
    setKeys([...keys, entry.key])
  }

  // ===== 重ねて持てる素材（欠片・書）の個数 =====
  const usedOf = (m) => (m.kind === 'shard' ? shardUse[m.id] : bookUse[m.id]) || 0

  const setUse = (m, n) => {
    setConfirming(false)
    setNotice(null)
    setPicking(null)
    if (m.kind === 'shard') {
      setShardUse((prev) => ({ ...prev, [m.id]: n }))
      return
    }
    const nextUse = { ...bookUse, [m.id]: n }
    if (n <= 0) delete nextUse[m.id]
    setBookUse(nextUse)
    const key = `book:${m.id}`
    if (n <= 0) {
      setKeepSkills(keepSkills.filter((k) => k !== key))
      return
    }
    // 書を選んだ時点で、空いている枠があれば「残すスキル」に入れる（同じスキルをもう残している時は、+値のチャンスになる）
    if (selectedSkills.some((e) => e.skillId === m.id)) return
    const entry = buildSkillPool(base, parents, nextUse).find((e) => e.key === key)
    if (entry && !validateSkillSelection(base, [...selectedSkills, entry])) setKeepSkills([...keepSkills, key])
    else setNotice(`スキルの枠がいっぱい。下の「残すスキル」でどれかを外して「${m.skill.name}」にチェックを入れる`)
  }

  // 個数を選ぶポップアップに出す説明・早見ボタン・その個数にした時の見込み
  const pickerProps = (m) => {
    const used = usedOf(m)
    const quick = [{ label: '1', value: 1 }]
    if (m.kind === 'shard') {
      const otherExp = gainedExp - shardExp(m.id) * used
      const toNext = shardsForNextPlus({ item: base, tier: m.id, have: m.count, otherExp })
      if (toNext && toNext > 1 && toNext < m.count) quick.push({ label: `次の+1まで（${toNext}）`, value: toNext })
      if (m.count > 1) quick.push({ label: '全部', value: m.count })
      return {
        quick,
        notes: [`合成の素材。1個で合成経験値 +${m.exp}`],
        preview: (n) => {
          const next = addPlusExp(base, otherExp + m.exp * n)
          return `合成経験値 +${m.exp * n} ／ +値 ${base.plus || 0} → ${next.plus}`
        },
      }
    }
    if (m.count > 1) quick.push({ label: '全部', value: m.count })
    const pv = previewSkillBook(base, m.id)
    const pct = (plus) => Math.round(skillPlusChance(plus) * 100)
    const owned = (base.skills || []).find((ref) => ref.skillId === m.id)
    return {
      quick,
      notes: [m.skill.desc, pv.kind === 'blocked' ? `🚫 ${pv.reason}` : null],
      preview: (n) => {
        if (n <= 0) return '使わない'
        if (pv.kind === 'blocked') return '使っても何も起きない'
        if (pv.kind === 'plus') return `+値が上がるチャンス ${pct(owned.plus || 0)}% × ${n}回`
        const rest = n > 1 ? ` ／ 残り${n - 1}冊で +1チャンス ${pct(0)}% × ${n - 1}回` : ''
        return pv.kind === 'add' ? `「${m.skill.name}」を覚える${rest}` : `枠がいっぱい。どれかと入れ替えて覚える${rest}`
      },
    }
  }
  const pickingMaterial = materials.find((m) => m.key === picking)

  const beforePlus = base.plus || 0
  const afterItem = { ...base, ...after }
  const beforeStats = getItemStats(base, jobLevel)
  const afterStats = getItemStats(afterItem, jobLevel)
  // 比べる数字：+値と、その装備が持っているステータス
  const rows = [
    { label: '+値', from: beforePlus, to: after.plus },
    ...STATS.filter(([key]) => (base[key] || 0) > 0).map(([key, label]) => ({ label, from: beforeStats[key], to: afterStats[key] })),
  ]
  const mainStat = (stats) => { const [key, label] = STATS.find(([k]) => (base[k] || 0) > 0) || STATS[0]; return `${label}${stats[key]}` }
  const color = RARITIES[base.rarity].color

  return (
    <>
      <div className="compare-title">⚒ 合成</div>
      <div className="compare-items">
        <div className="compare-side">
          <EquipCell item={base} stat={mainStat(beforeStats)} label="今：" handlers={{ onClick: () => onOpenDetail(base.id) }} />
          <span className="compare-name" style={{ color }}>{displayName(base)}</span>
        </div>
        <span className="compare-arrow" aria-label="から">→</span>
        <div className="compare-side">
          {hasMaterial ? (
            <>
              <EquipCell item={afterItem} stat={mainStat(afterStats)} label="合成後：" />
              <span className="compare-name" style={{ color }}>{displayName(afterItem)}</span>
            </>
          ) : (
            <>
              <div className="equip-cell empty" />
              <span className="compare-meta">下から素材を選ぶ</span>
            </>
          )}
        </div>
      </div>
      <div className="compare-table">
        {rows.map(({ label, from, to }) => (
          <div key={label} className="compare-row">
            <span className="compare-label">{label}</span>
            <span>{from}</span>
            <span className="compare-to">→</span>
            {hasMaterial ? <b>{to}</b> : <span className="compare-none">－</span>}
            <span className={`compare-diff${to > from ? ' up' : ''}`}>{!hasMaterial ? '' : to > from ? `+${to - from}` : '±0'}</span>
          </div>
        ))}
      </div>
      <div className="fusion-exp">
        <div className="bar-bg">
          <div className="bar-fill fusion-bar" style={{ width: `${Math.min(100, (after.plusExp / expToNextPlus(after.plus)) * 100)}%` }} />
        </div>
        <div className="fusion-exp-line">
          <span>合成経験値 +{gainedExp}</span>
          <span>次の+1まで {expToNextPlus(after.plus) - after.plusExp}</span>
        </div>
        {overCap && (
          <div className="fusion-cap-note">⚠️ 効果が出るのは、今の職業レベルと同じ +{jobLevel} まで。+値は残る</div>
        )}
      </div>

      {/* 実行（押し間違い防止に2段階） */}
      {confirming && (
        <div className="depart-note">
          {[parents.length > 0 && `親の装備${parents.length}個`, usedShardCount > 0 && `欠片${usedShardCount}個`, usedBookCount > 0 && `スキルの書${usedBookCount}冊`].filter(Boolean).join('・')}は消える。
          {droppedCount > 0 && `残さないスキル・エンチャント${droppedCount}個も消える。`}元に戻せない
          {usedParents.length > 0 && `。親の装備は ${[...new Set(usedParents)].join('・')} に入っていて、そこの枠は空く`}
        </div>
      )}
      <div className="compare-actions">
        {!confirming ? (
          <button className="equip-action-btn change" disabled={!hasMaterial || Boolean(bookError)} onClick={() => setConfirming(true)}>合成する</button>
        ) : (
          <>
            <button
              className="equip-action-btn fusion-run"
              onClick={() => onConfirm({ parents, shardsUsed: shardUse, booksUsed: bookUse, keepSkillKeys: keepSkills, keepEnchantKeys: keepEnchants })}
            >
              合成を実行
            </button>
            <button className="equip-action-btn compare-remove" onClick={() => setConfirming(false)}>やめる</button>
          </>
        )}
      </div>
      {(notice || bookError) && <div className="depart-note">{notice || `${bookError}（枠がいっぱいなら、先にどれかのチェックを外す）`}</div>}

      <div className="compare-list">
        {/* ボックス：素材にできる物を1つの一覧に並べる。重ねて持てる素材（欠片・書）が先、そのあとに親にできる装備 */}
        <h2 className="section-label">ボックスから素材を選ぶ</h2>
        {materials.length === 0 && candidates.length === 0 ? (
          <div className="equip-hint">
            素材にできる物を持っていない。{SHARD_NAME}は敵を倒すと手に入る。同じ部位で装備中でない装備も素材（親）にできる
          </div>
        ) : (
          <>
          <div className="compare-hint fusion-hint">
            {materials.length > 0 && `欠片${base.slot === 'weapon' ? 'と書' : ''}は押すと個数を選ぶ。`}装備は短く押すと親（消える）、長押しで詳細
          </div>
          <div className="equip-grid">
            {materials.map((m) => (
              <MaterialCell key={m.key} material={m} used={usedOf(m)} handlers={{ onClick: () => setPicking(m.key) }} />
            ))}
            {candidates.map((c) => {
              const picked = parentIds.includes(c.id)
              return (
                <EquipCell
                  key={c.id}
                  item={c}
                  stat={`+${equipMaterialExp(c)}`}
                  mark={picked ? '親' : usedMark(c.id)}
                  markKind={!picked && usedMark(c.id) ? 'other' : null}
                  picked={picked}
                  handlers={longPress(() => onOpenDetail(c.id), () => toggleParent(c))}
                />
              )
            })}
          </div>
          </>
        )}

        {/* 引き継ぎ：ベースと親が持っているものから、枠に入るだけ選ぶ */}
        {base.slot === 'weapon' && (
          <>
            <h2 className="section-label">残すスキル（{selectedSkills.length}/{skillSlots}枠）</h2>
            <div className="chip-list">
              {skillPool.length === 0 && <span className="skill-chip empty">スキルなし</span>}
              {skillPool.map((e) => {
                const skill = ALL_SKILLS_BY_ID[e.skillId]
                const on = keepSkills.includes(e.key)
                // 書のスキルをもうほかで残している時は、書は+値のチャンスに回る（残すほうのチップにチャンスが出る）ので、書のチップは出さない
                if (e.fromBook && !on && selectedSkills.some((x) => x.skillId === e.skillId)) return null
                return (
                  <button
                    key={e.key}
                    className={`skill-chip keep-chip ${skill.element ? `elem-${skill.element}` : 'elem-none'} ${on ? 'selected' : 'off'} ${e.blocked ? 'blocked' : ''}`}
                    onClick={() => (e.blocked ? setNotice(e.blocked) : toggleKeep('skill', e))}
                  >
                    {e.blocked ? '🚫' : on ? '☑' : '☐'} {'★'.repeat(skill.star)} {skill.name}{e.plus > 0 ? `(+${e.plus})` : ''}
                    {!e.fromBase && <small> ←{e.fromBook ? `書${e.count > 1 ? `×${e.count}` : ''}` : '親'}{e.blocked ? `（${WEAPON_TYPES[skill.weaponType].name}用）` : ''}</small>}
                    {/* 同じスキルが素材側にあると、+値が上がるチャンス（1個につき1回抽選） */}
                    {on && skillDupCounts[e.key] > 0 && skillPlusChance(e.plus) > 0 && (
                      <small className="skill-plus-chance">
                        {' '}✨+1チャンス {Math.round(skillPlusChance(e.plus) * 100)}%{skillDupCounts[e.key] > 1 ? `×${skillDupCounts[e.key]}回` : ''}
                      </small>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        )}
        <h2 className="section-label">残すエンチャント（{selectedEnchants.length}/{enchantSlots}枠）</h2>
        <div className="chip-list">
          {enchantSlots === 0 && enchantPool.length === 0 && (
            <span className="skill-chip empty">このレア度にはエンチャント枠がない</span>
          )}
          {enchantSlots > 0 && enchantPool.length === 0 && <span className="skill-chip empty">エンチャントなし</span>}
          {enchantPool.map((e) => {
            const on = keepEnchants.includes(e.key)
            return (
              <button
                key={e.key}
                className={`skill-chip enchant-chip keep-chip ${e.kind} ${on ? 'selected' : 'off'}`}
                onClick={() => toggleKeep('enchant', e)}
              >
                {on ? '☑' : '☐'} ✦ {e.name.replace('%', '')}{e.value}%
                {!e.fromBase && <small> ←親</small>}
              </button>
            )
          })}
        </div>
        <div className="equip-hint">
          チェックを付けたものが合成後に残る。外したものは消える
          {base.slot === 'weapon' && `。スキルは同じ武器種（${WEAPON_TYPES[base.weaponType].name}）用と属性スキルだけ引き継げる。残すスキルと同じスキルを親や書も持っていると、たまにそのスキルに+値が付く（+値が高いほど付きにくい）`}
        </div>
      </div>

      {/* 重ねて持てる素材を押した時：個数を選ぶ */}
      {pickingMaterial && (
        <CountPicker
          key={pickingMaterial.key}
          material={pickingMaterial}
          value={usedOf(pickingMaterial)}
          {...pickerProps(pickingMaterial)}
          onConfirm={(n) => setUse(pickingMaterial, n)}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  )
}
