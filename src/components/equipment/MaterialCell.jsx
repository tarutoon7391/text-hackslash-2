// 素材のマス（強化の欠片・スキルの書）。装備のマスと同じ大きさで、ボックスの中に一緒に並ぶ
// 右上＝持っている数、下＝ランクやスキルの名前、左上＝合成で使う数（選んだ時だけ）
// handlers を渡すと押せるマス（button）になる
export const materialIcon = (material) => (material.kind === 'shard' ? '🔷' : '📜')

export default function MaterialCell({ material, used = 0, handlers = null }) {
  const Tag = handlers ? 'button' : 'div'
  return (
    <Tag
      className={`equip-cell material ${material.kind} elem-${material.element || 'none'}${used > 0 ? ' picked' : ''}`}
      aria-label={`${material.name} ${material.count}${material.unit}${used > 0 ? `（${used}${material.unit}使う）` : ''}`}
      aria-pressed={(handlers && used > 0) || undefined}
      {...handlers}
    >
      {used > 0 && <span className="equip-cell-mark">{used}{material.unit}</span>}
      <span className="equip-cell-count">×{material.count}</span>
      <span className="equip-cell-icon">{materialIcon(material)}</span>
      <span className="equip-cell-stat">{material.label}</span>
    </Tag>
  )
}
