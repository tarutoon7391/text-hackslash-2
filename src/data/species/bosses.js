// ボスの見た目（24×24）
// ボスは雑魚より大きく描く。戦闘画面では168pxで表示するので、24マスだと1マス7pxになる
// キーは種族の id と同じ。種族の定義（名前・階など）は属性ごとのファイル（fire.js など）に書く
// 既存ボス5体（炎の魔人・大海蛇・雷神ゴーレム・岩石巨人・光の天使）は今は属性ファイルの16×16のまま。
//   24×24に描き直したら、ここに同じ id で置いて、属性ファイルの16×16を消す（同じキーを2か所に置くと検査で止まる）
// 書き方と絵のルールは docs/enemy-art/README.md と RULES.md

export const BOSS_SPRITES = {
  eclipseOwl: [
    '.....oo..........oo.....',
    '.....omo........omo.....',
    '.....ommoooooooommo.....',
    '....ommmmddmmddmmmmo....',
    '....ommyyymmmmyyymmo....',
    '....omyyyyymmyyyyymo....',
    '....omyywkymmywkyymo....',
    'oo..omyykkyggykkyymo..oo',
    'oLo.ommyyymggmyyymmo.oDo',
    'oLo.ommmmmmmmmmmmmmo.oDo',
    'oLo.ommmmmmmmmmmmmmo.oDo',
    'oLLodommlmmmmmmlmmodoDDo',
    'oLLodommmlmmmmlmmmodoDDo',
    'oLLodommmmllllmmmmodoDDo',
    '.oLodommlmmmmmmlmmodoDo.',
    '.oLodommmlmmmmlmmmodoDo.',
    '..oMoommmmllllmmmmooDo..',
    '..oModmmmmmmmmmmmmdoDo..',
    '...oMooommmoommmoooDo...',
    '....oMMMgggMMgggMMMo....',
    '.....ooMMMMMMMMMMoo.....',
    '.......ooDDDDDDoo.......',
    '.........oooooo.........',
    '........................',
  ],
}
