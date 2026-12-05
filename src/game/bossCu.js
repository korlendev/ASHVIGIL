// Sprite vẽ lại cho 4 boss cũ của Pixel Swarm. Cần bossMoi.
import { BOSS_SPRITES } from './bossMoi';

Object.assign(BOSS_SPRITES, {
  mocVuong: {
    pal: { w: '#7a5230', W: '#bd8d52', k: '#3d2416', g: '#4f9a32', G: '#9bd857', d: '#2b5c22', y: '#ffe14a', c: '#d4ff66' },
    ink: '#07100a', legRow: 21, aura: '#9be03c',
    rows: [
      '............', '.W..........', '.W..W.......', '..W.W......g', '..WWw....g.g', '...Ww...gGgG',
      '....ww.gGGGc', '.....wgGGGgg', '......dgdgdd', '.....wWWWWWW', '.....wkkkwww', '.....wkyykww',
      '..gg.wwkkwWk', '.gGGgwwwwwwk', 'gGGgwWwkkkkk', 'ddgwWwwkckkc', '.WwwwkWkkkkk', '.Wwk.kwWwwwc',
      'Wwk..kwwWwcc', 'WWwk..wkwwkc', 'W.W.k.wwkkww', '......Wwk.kk', '.....Wwwk...', '...WWwk.wk..'],
    fx(fill, t, atk) { // bào tử bay, lúc đánh thì rễ đâm lên
      for (let i = 0; i < 7; i++) {
        const life = (t * 0.45 + i * 0.29) % 1;
        const x = Math.round(2 + (i * 13) % 28 + Math.sin(t * 3 + i) * 1.5);
        fill(x, Math.round(27 - life * 24), 1, 1, i % 2 ? '#d4ff66' : '#9bd857', Math.sin(life * Math.PI));
      }
      if (atk) for (const x of [1, 4, 27, 30]) {
        const h = Math.round(atk * (4 + Math.sin(t * 12 + x) * 2));
        fill(x, 30 - h, 1, h, '#bd8d52', 1); fill(x, 30 - h, 1, 1, '#d4ff66', 1);
      }
    },
  },
  huyetGiap: {
    pal: { r: '#a3242c', R: '#e8545c', q: '#5c0f18', h: '#f0e4c8', y: '#ffcf4a', e: '#ffb020', k: '#150306', s: '#8d96a8', S: '#eef3fb' },
    ink: '#120406', legRow: 21, aura: '#ff3b30',
    rows: [
      '............', '....h.......', '...hh.......', '...hh.....yy', 'S..hhh....yy', 'SS..hhrRRRyy',
      'Ss...rRrrryy', 'Ss..rRrryyyr', 'Ss..ryyyrrrr', 'Ss..rkkkkkkr', 'Ss..rkeekkkr', 'Ss..rkkkkkrr',
      'Ss...qssssss', 'Ss.RRqskhkhk', 'SsRRrr.qssss', 'yyyRrrRRRRRy', '.qqrrqrrrryy', '.qrr.qrrrrry',
      '.yy..qyyyyyy', '..y.rRrrqrrr', '....rrrqrRrq', '....qqq.rrr.', '.......Rrr..', '......qqqq..'],
    fx(fill, t, atk) { // ánh thép chạy dọc đao, lúc đánh hiện vệt chém chữ thập
      const g = Math.floor((t * 14) % 22);
      for (const x of [4, 27]) if (g < 10) fill(x, 9 + g, 1, 2, '#ffffff', 1);
      if (atk && Math.floor(t * 10) % 2 === 0) for (let i = 0; i < 28; i++) {
        const a = Math.sin(i / 27 * Math.PI);
        fill(2 + i, 3 + i, 2, 1, '#ffd0c8', a * atk); fill(29 - i, 3 + i, 2, 1, '#ff5a4a', a * atk);
      }
    },
  },
  nhatThuc: {
    pal: { y: '#ffc52e', Y: '#fff3a8', o: '#f07a14', b: '#9c4406', k: '#1b0d12', K: '#4a2430', r: '#ff3d1c' },
    ink: '#150a02', legRow: 24, aura: '#ffc52e',
    rows: [
      '...........Y', '......o....y', '......yo..oy', '..o....yoyyy', '..yo...yYYYY', '...yo.yYkkkk',
      '......ykkkkr', '.....yykkkkk', '.oyy.ykkyyyy', '.....ykkykry', '.....ykkyyyy', '......ykkyyb',
      '......yykkyk', '.......yyyyy', '.yYYyokKyyyy', '.yyookkKKyrr', '.oKKk.kKKkyr', '.kKk..kKKKyy',
      'yYy..oyyyyyy', 'yoy...kKKyKk', '.....kKKKyKk', '....kKKkoyok', '....oy.koy.o', '.....o...o..'],
    fx(fill, t, atk) { // 10 cầu lửa quay quanh = đòn bắn 10 hướng
      for (let i = 0; i < 10; i++) {
        const a = t * (0.8 + atk * 3) + i * Math.PI / 5, r = 14 + atk * Math.sin(t * 9);
        const x = Math.round(15 + Math.cos(a) * r), y = Math.round(15 + Math.sin(a) * r);
        fill(x, y, 2, 2, '#f07a14', 1); fill(x, y, 1, 1, '#fff3a8', 1);
      }
    },
  },
  hacVuong: {
    pal: { p: '#4a2270', P: '#8a4fbd', q: '#27113f', k: '#0d0716', d: '#2c1f42', y: '#e8b130', Y: '#fff0a8', b: '#8a5f10', e: '#e6b8ff', v: '#b45cff' },
    ink: '#08040f', legRow: 22, aura: '#b45cff',
    rows: [
      '...........Y', '......Y....y', '......y..y.y', '......yy.yyy', '......yyyyyv', '......ybyyby',
      '..P...PPPPPP', '..PP..Pkkkkk', '..PpP.Pkkkkk', '..PppPPeekkk', '..PppPPkeekk', '...PpPPkkkkk',
      '..yyPP.PkYkk', '.yYyypy.PPPP', 'yyyPppyyyyyv', 'qPPpppqddyvv', 'Pppqyyqdddyv', 'Ppqq..pdddyy',
      'Ppq..Ppyyyyy', 'Ppq.Pppdddyd', 'Ppq.Pppddydd', 'Pp.qPpqddydd', 'P.qPpq.qqyqq', '..q.q..kkkk.'],
    fx(fill, t, atk) { // mưa cầu tối
      const n = atk ? 9 : 4;
      for (let i = 0; i < n; i++) {
        const life = (t * (0.5 + atk) + i * 0.618) % 1;
        const x = (i * 11 + 1) % 30, y = Math.round(life * 28);
        fill(x, y - 2, 1, 2, '#8a4fbd', 0.5); fill(x, y, 2, 2, '#b45cff', 1); fill(x, y, 1, 1, '#f1d8ff', 1);
      }
    },
  },
});
