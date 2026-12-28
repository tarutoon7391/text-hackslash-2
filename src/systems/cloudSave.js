// アカウントに置くセーブの部品（React・通信なし。Nodeのテストでもそのまま動く）
// - 端末のセーブ（localStorage の th2-save-v1:〜）を1つのまとまりにする／まとまりを端末へ書き戻す
// - 「どちらのセーブを使うか」を決めるための要約と判定
// セーブの中身の形は変えない。古いセーブの補正（足りない項目を既定値で補う）は、
// 今まで通り各 state の migrate が読みこむ時に行う（アカウントから読みこんだ後は画面を開き直すので必ず通る）
import { SAVE_PREFIX } from './saveStorage.js'

// 端末のセーブを { キー名: 値 } にまとめる（壊れていて読めないキーは入れない）
export function collectLocalSave(storage) {
  const data = {}
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key || !key.startsWith(SAVE_PREFIX)) continue
    try {
      const value = JSON.parse(storage.getItem(key))
      if (value !== undefined) data[key.slice(SAVE_PREFIX.length)] = value
    } catch {
      // 壊れた値は送らない
    }
  }
  return data
}

// まとまりを端末のセーブとして書き戻す（今ある端末のセーブは消して入れ替える）
// 途中で書けなくなったら（容量超過など）、元のセーブに戻してからエラーを投げる。半端な状態は残さない
export function applySaveToStorage(storage, data) {
  const old = new Map()
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && key.startsWith(SAVE_PREFIX)) old.set(key, storage.getItem(key))
  }
  const clear = () => {
    const keys = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key && key.startsWith(SAVE_PREFIX)) keys.push(key)
    }
    for (const key of keys) storage.removeItem(key)
  }
  clear()
  try {
    for (const [name, value] of Object.entries(data || {})) {
      storage.setItem(SAVE_PREFIX + name, JSON.stringify(value))
    }
  } catch (err) {
    clear()
    for (const [key, value] of old) storage.setItem(key, value)
    throw err
  }
}

// キーの並び順に左右されない文字列にする（中身が同じかどうかを比べるため）
export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v === undefined ? null : v)).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).filter((k) => value[k] !== undefined).sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

// 中身の指紋（同じ中身なら同じ文字列になる。暗号用ではなく、見比べるためだけのもの）
export function saveHash(data) {
  const text = stableStringify(data)
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193)
    h2 = Math.imul(h2 + c, 0x85ebca6b) ^ (h2 >>> 13)
  }
  return `${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}-${text.length}`
}

// 「どっちのセーブ？」の画面に出す要約
export function summarizeSave(data) {
  const d = data || {}
  const checkpoints = Array.isArray(d.checkpoints) ? d.checkpoints.filter((f) => Number.isFinite(f)) : []
  const levels = d.jobLevels && typeof d.jobLevels === 'object'
    ? Object.values(d.jobLevels).map((j) => (j && Number.isFinite(j.level) ? j.level : 1))
    : []
  const bestiary = d.bestiary && typeof d.bestiary === 'object' ? Object.values(d.bestiary) : []
  return {
    deepestFloor: checkpoints.length ? Math.max(1, ...checkpoints) : 1, // 一番深いチェックポイント
    topJobLevel: levels.length ? Math.max(1, ...levels) : 1,
    itemCount: Array.isArray(d.items) ? d.items.length : 0,
    monsterCount: Array.isArray(d.monsters) ? d.monsters.length : 0,
    defeatedSpecies: bestiary.filter((e) => e && e.defeated > 0).length,
  }
}

// 遊んだ跡があるか（開いただけの新しい端末は「無い」。初期装備が配られているだけなら進み具合とは数えない）
export function hasProgress(data) {
  const d = data || {}
  const s = summarizeSave(d)
  if (s.deepestFloor > 1 || s.topJobLevel > 1 || s.monsterCount > 0 || s.defeatedSpecies > 0) return true
  const anyExp = d.jobLevels && typeof d.jobLevels === 'object' && Object.values(d.jobLevels).some((j) => j && j.exp > 0)
  const anyCount = (obj) => obj && typeof obj === 'object' && Object.values(obj).some((n) => n > 0)
  return Boolean(anyExp || anyCount(d.shards) || anyCount(d.skillBooks))
}

// ログイン中に、端末のセーブとアカウントのセーブをどうするかを決める
//   serverRev：アカウント側のセーブの版（無ければ0）
//   meta：この端末が最後に合わせた時の記録 { rev, dirty }（このアカウントで一度も合わせていなければ null）
//   localHasProgress：端末のセーブに遊んだ跡があるか
// 戻り値：'upload'（端末→アカウント）／'download'（アカウント→端末）／'conflict'（本人に選んでもらう）／'none'
export function decideSync({ serverRev, meta, localHasProgress }) {
  const server = serverRev || 0
  if (!meta || meta.rev == null) {
    if (server === 0) return 'upload'
    return localHasProgress ? 'conflict' : 'download'
  }
  if (server === 0) return 'upload' // アカウント側が空になっていたら、端末のものを置き直す
  if (server === meta.rev) return meta.dirty ? 'upload' : 'none'
  return meta.dirty ? 'conflict' : 'download' // 別の端末が先に進めていた
}
