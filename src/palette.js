// One place to tune the colour mood: late summer afternoon, warm air, cool shade.
export const PALETTE = {
  skyTop: '#5f8fa6',
  skyMid: '#d9b48a',
  horizon: '#f0a565',
  sunGlow: '#ffd59a',
  fog: '#e9a46c',
  sun: '#ffb36b',
  hemiSky: '#8fb0c8',
  hemiGround: '#6b4a3a',
  hills: ['#e2b493', '#d3a08f', '#c29090', '#d4a071'], // farthest first; nearest is the golden grass hills
  ground: '#a2853f',
  pineNeedles: ['#3f5c48', '#4d6b46', '#365244', '#5a7244', '#41604f'],
  pineBark: '#7a4630',
  deadBark: '#8c8478',
  species: {
    oak: { bark: '#5a4a3c', leaf: ['#4b5e35', '#55663a', '#43552f'] },
    plane: { bark: '#b3a890', leaf: ['#7d9440', '#8a9e48', '#728a3c'] },
    pistache: { bark: '#5e4a3a', leaf: ['#d0662e', '#c44a2a', '#e08a35', '#b8a040'] },
    olive: { bark: '#7c7466', leaf: ['#8e9a78', '#9aa585', '#808d6c'] },
    redwood: { bark: '#8a4a32', leaf: ['#2f4a3a', '#34503c', '#2a4234'] },
  },
  myrtleBark: '#a89584',
  myrtleLeaf: '#5f7a3c',
  myrtleBloom: ['#e0609a', '#c2457f', '#b07fcf', '#f2e4ea', '#ea7fa9'],
  litter: ['#8a5a3a', '#a8743f', '#6e4a30', '#b88a50', '#e07aa6'], // fallen pine needles, a few crape myrtle petals
  wall: '#e4d6bd',
  trim: '#7d6f62',
  glass: '#33464c',
}

export const SUN_DIR = [-0.85, 0.3, 0.35] // low in the south-west: warm side light on the plaza, long shadows
