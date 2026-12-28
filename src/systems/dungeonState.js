// ダンジョン状態管理（GDD 14番）
// - 現在の階層／到達済みチェックポイント一覧／最高到達階／現在のゾーン属性
// - React state（カスタムフック）で管理。DB永続化はフェーズ3以降（リロードで消えてよい）
// - 純粋関数（floorToZoneElement等）はスモークテストからも使うためフックと分離して定義
import { useState } from 'react'
import { usePersistentState } from './saveStorage.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { deepestFloorOf } from './rankingRecord.js'

// 階層→ゾーン属性（5階ブロックごとに火→水→雷→土→光→闇を巡回、30階で一周し以降も継続）
export function floorToZoneElement(floor) {
  const { blockSize, zoneRotation } = DUNGEON_CONFIG
  const blockIndex = Math.floor((floor - 1) / blockSize)
  return zoneRotation[blockIndex % zoneRotation.length]
}

// ブロック最終階（5階目）＝ボス階
export function isBossFloor(floor) {
  return floor % DUNGEON_CONFIG.blockSize === 0
}

// ブロック内の何階目か（1〜blockSize）
export function floorInBlock(floor) {
  return ((floor - 1) % DUNGEON_CONFIG.blockSize) + 1
}

// ダンジョン状態のカスタムフック
export function useDungeonState() {
  const [currentFloor, setCurrentFloor] = useState(null) // null=ダンジョン外（ロビー）
  // 到達済みチェックポイント（1階は固定解放）。端末内に保存する
  const [checkpoints, setCheckpoints] = usePersistentState('checkpoints', [1], (saved) => {
    const list = Array.isArray(saved) ? saved.filter((f) => Number.isInteger(f) && f >= 1) : []
    return [...new Set([1, ...list])].sort((a, b) => a - b)
  })

  // 最高到達階（足を踏み入れた一番深い階）。ランキングに使う。端末内に保存する
  // この記録が無かった頃のセーブは1で補う（下の deepestFloorOf が、一番深いチェックポイントを代わりに使う）
  const [reachedFloor, setReachedFloor] = usePersistentState('deepestFloor', 1, (saved) => (Number.isInteger(saved) && saved >= 1 ? saved : 1))

  // 階に入る：今の階を変えて、今までで一番深ければ記録する
  const goToFloor = (floor) => {
    setCurrentFloor(floor)
    setReachedFloor((prev) => Math.max(prev, floor))
  }
  const enterDungeon = (startFloor) => goToFloor(startFloor)
  const advanceFloor = () => {
    if (currentFloor != null) goToFloor(currentFloor + 1)
  }
  const leaveDungeon = () => setCurrentFloor(null)

  // ボス撃破時に次ブロックの先頭階を到達済みとして記録する
  const unlockCheckpoint = (floor) => {
    setCheckpoints((prev) => (prev.includes(floor) ? prev : [...prev, floor].sort((a, b) => a - b)))
  }

  const deepestFloor = deepestFloorOf({ deepestFloor: reachedFloor, checkpoints })

  return { currentFloor, checkpoints, deepestFloor, enterDungeon, advanceFloor, leaveDungeon, unlockCheckpoint }
}
