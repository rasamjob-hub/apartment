// Converts positions traced from the current plan photo into true metres, using the room sizes
// printed on the builder's plan (flats 01 + 02): living 9'0" x 14'6" each, bedroom 9'3" x 10'0",
// kitchen 7'0" x 10'0", toilets 4'0" x 7'0" and 4'3" x 7'0", deck 4'0". The layout itself is unchanged.
const interp = (k) => (v) => {
  let i = 1; while (i < k.length - 1 && v > k[i][0]) i++;
  const [a, A] = k[i - 1], [b, B] = k[i]; return v === b ? B : v === a ? A : +(A + ((v - a) / (b - a)) * (B - A)).toFixed(4);
};
export const X = interp([[0, 0], [.22, .2], [1.62, 1.42], [1.77, 1.56], [3.33, 3.02], [3.48, 3.17], [4.29, 3.87], [4.47, 4.01], [4.85, 4.38], [4.95, 4.47], [5.76, 5.3], [5.98, 5.52], [8.83, 8.263], [9.05, 8.463]]);
const rooms = interp([[0, 0], [.22, .2], [3.46, 3.25], [3.62, 3.38], [5.94, 5.51], [6.12, 5.665], [8.42, 7.795], [8.6, 7.925], [11.96, 10.975], [12.17, 11.175]]);
const hall = interp([[-.08, -.37], [-.02, -.33], [1.2, .9075], [1.38, 1.0875], [5.54, rooms(5.54)], [6.66, rooms(6.66)], [8.58, rooms(8.58)], [9.56, rooms(9.56)], [11.02, 10.0875], [11.2, 10.2675], [12.34, 11.505], [12.4, 11.545]]);
export const Z = (z, x = 0) => (x > 5.8 ? hall : rooms)(z);       // x = traced x, picks hall or room side
export const box = ([a, b, c, d]) => [X(a), Z(b, c), X(c), Z(d, c)];
export const at = (x, z) => [X(x), Z(z, x)];
export const W = 8.463, L0 = -.37, L1 = 11.545;                     // outer width, west and east ends
