// 自己紹介コメントの状態（端末内セーブに入り、ログイン中はアカウントにも保存される）
// 書いていなければ ''（見せる時に「よろしくお願いします！」になる）。旧セーブ互換：無ければ ''
import { usePersistentState } from './saveStorage.js'
import { cleanComment } from './profileData.js'

export function useProfileComment() {
  const [comment, setComment] = usePersistentState('profileComment', '', cleanComment)
  return { comment, saveComment: (text) => setComment(cleanComment(text)) }
}
