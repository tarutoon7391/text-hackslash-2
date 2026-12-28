// 回数制限（同じ相手からの連続した失敗を止める）
// メモリの中だけで数える簡単なもの。サーバーを再起動すると消える
export function createRateLimiter({ max, windowMs, now = () => Date.now() }) {
  const hits = new Map() // key → 時刻の配列

  const recent = (key) => {
    const since = now() - windowMs
    const list = (hits.get(key) || []).filter((t) => t > since)
    if (list.length) hits.set(key, list)
    else hits.delete(key)
    return list
  }

  return {
    // 今は止められているか
    isBlocked(key) {
      return recent(key).length >= max
    },
    // 1回ぶん数える
    hit(key) {
      const list = recent(key)
      list.push(now())
      hits.set(key, list)
      // 古い記録がたまり続けないよう、時々まとめて掃除する
      if (hits.size > 5000) for (const k of [...hits.keys()]) recent(k)
    },
    // 成功したら数え直す
    reset(key) {
      hits.delete(key)
    },
  }
}
