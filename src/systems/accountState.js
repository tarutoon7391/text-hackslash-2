// アカウントの状態をReactから使うためのフック（中身の進行役は accountSync.js）
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createAccountApi } from './accountApi.js'
import { createAccountController } from './accountSync.js'
import { freezeSaves, subscribeSaveWrites } from './saveStorage.js'

// localStorage を安全に取り出す（無い環境や、ブラウザの設定で使えない時は null）
function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

// canReload：今、画面を開き直してもよいか（探索中は false にして、勝手にセーブを入れ替えない）
export function useAccount({ canReload = true } = {}) {
  const canReloadRef = useRef(canReload)
  canReloadRef.current = canReload
  const ref = useRef(null)
  if (!ref.current) {
    ref.current = createAccountController({
      api: createAccountApi(),
      // localStorage が無い環境（Nodeでのテスト・SSR）では start が呼ばれないので、実際に触るのはブラウザだけ
      storage: safeStorage(),
      reload: () => window.location.reload(),
      freeze: freezeSaves,
      canReload: () => canReloadRef.current,
    })
  }
  const controller = ref.current
  const state = useSyncExternalStore(controller.subscribe, controller.getState, controller.getState)

  useEffect(() => {
    if (!safeStorage()) return undefined // 端末に保存できない環境では、アカウントも使わない（入口は出ない）
    controller.start()
    const unsubscribe = subscribeSaveWrites(controller.notifyLocalWrite)
    const onVisibility = () => (document.visibilityState === 'hidden' ? controller.onHidden() : controller.onVisible())
    const onOnline = () => controller.onVisible()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', onOnline)
    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', onOnline)
      controller.stop()
    }
  }, [controller])

  return { ...state, controller }
}
