/** Fixed design decisions from the handoff (DESIGN.md). Not content — these don't change per visitor. */

export const CH_COLORS = ['#C9A27E', '#7FBCD9', '#7EC29A', '#F09A88', '#B9A0D6', '#E8C46A', '#9FB8C9', '#D6A3B8']
export const chColor = (i: number) => CH_COLORS[((i % CH_COLORS.length) + CH_COLORS.length) % CH_COLORS.length]

export const MODES = ['開關式（會晃、會過衝）', '閉迴路 PID（平穩）', '感測融合（自動避障）', '自主導航（點哪去哪）']
export const PACK_NAMES = ['腰包', '書包', '大背包', '冒險背包']
export const NOTE_COLS = ['#D94F3D', '#3E7CB1', '#F2B33D', '#9B6BB0', '#5A9E6F']

export type HeroKey = 'book' | 'coffee' | 'dance' | 'gear'

export interface HeroDef {
  key: HeroKey
  shirt: string
  move: string
  /** Ability cooldown in seconds. */
  cd: number
  desc: string
  doing: string
  playlist: string
}

export const HERO_DEF: Record<HeroKey, Omit<HeroDef, 'key'>> = {
  book: {
    shirt: '#2F6E5E',
    move: '翻書',
    cd: 8,
    desc: '翻開書，遠處每間店在講什麼都看得到。',
    doing: '書攤開拿在手上，邊走邊讀，讀完一頁翻一頁。',
    playlist: 'https://open.spotify.com/playlist/37i9dQZF1DX5qwHeIGQ14o',
  },
  coffee: {
    shirt: '#7A4A2A',
    move: '沖一杯',
    cd: 8,
    desc: '手沖一杯喝下去，衝刺幾秒。',
    doing: '卡其色圍裙，細嘴壺不離手，走到哪沖到哪。',
    playlist: 'https://open.spotify.com/playlist/37i9dQZF1DWTr1aQUUVrXx',
  },
  dance: {
    shirt: '#9B6BB0',
    move: '跳一段',
    cd: 1.6,
    desc: '跳起來越過路上的障礙，落地鎖住，附近的店會跟著亮。',
    doing: '跳 Locking：轉手、鎖住、指出去，每一拍都停得乾淨。',
    playlist: 'https://open.spotify.com/playlist/1PJafYDr8PayrvF38Na8Hn',
  },
  gear: {
    shirt: '#D9822B',
    move: '做一盞燈',
    cd: 1.5,
    desc: '在腳邊做一盞燈留下來。走進迷霧時，可以一路留下路標。',
    doing: '一手麵包板、一手烙鐵，板子上插滿線，身邊跟著自己做的小無人機。',
    playlist: 'https://open.spotify.com/playlist/67rpmdQUzd7YjPH6zQXb2z',
  },
}

/** 8×8 pixel icons for the four interests (and a few spares the backpack can use). */
export const PAL: Record<string, string> = {
  K: '#2B1D2E',
  R: '#C8553D',
  r: '#8E3A2A',
  W: '#F4EBDD',
  Y: '#F2B33D',
  d: '#6E4426',
  g: '#C9D2DC',
  G: '#5E6B7A',
  B: '#3E7CB1',
}
export const ICONS: Record<string, string[]> = {
  book: ['KKKKKKKK', 'KrRRRRRK', 'KrRWWRRK', 'KrRRRRRK', 'KrRWWWRK', 'KrRRRRRK', 'KrRRRRRK', 'KKKKKKKK'],
  coffee: ['..g.g...', '...g....', 'KKKKKK..', 'KddddKKK', 'KWWWWK.K', 'KWWWWKKK', 'KWWWWK..', '.KKKK...'],
  dance: ['..KK....', '..KK..K.', '.KRRRK..', 'K.RR....', '..RR....', '.K..K...', 'K....K..', '........'],
  gear: ['...YY...', '.YYYYYY.', '.YY..YY.', 'YY....YY', 'YY....YY', '.YY..YY.', '.YYYYYY.', '...YY...'],
}

export const FOG_LINES: [number, string][] = [
  [0, '地圖到這裡就沒有了。再往前，是還沒有人寫下來的地方。'],
  [40, '路越來越淡。接下來的方向，要邊走邊找。'],
  [110, '還在往前走。這就是我想做的事：在不知道答案的地方，找出解法。'],
  [220, '你已經走得很遠了。要不要回聯絡站，跟我交換下一本書？'],
]
