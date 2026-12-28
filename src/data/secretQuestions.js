// 秘密の質問（パスワードを忘れた時の本人確認に使う）
// 登録する人がこの中から1つ選んで、答えを決める。サーバーとゲームの両方がこの一覧を使う
// 質問を足す時はここに1行足すだけ。すでに誰かが選んでいる質問のID（左側）は変えない・消さない
export const SECRET_QUESTIONS = {
  pet: '初めて飼ったペットの名前は？',
  school: '通っていた小学校の名前は？',
  town: '生まれた町の名前は？',
  food: '子どものころ一番好きだった食べ物は？',
  game: '初めて遊んだゲームのタイトルは？',
  nickname: '子どものころのあだ名は？',
}

export const SECRET_QUESTION_IDS = Object.keys(SECRET_QUESTIONS)

export function secretQuestionText(id) {
  return SECRET_QUESTIONS[id] || ''
}
