/** What the game is running on. */
const media = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches, asked = typeof location === 'undefined' ? '' : location.search;
/** Phones and tablets: smaller pictures on the walls, less grass, a plainer shadow. `?lite` tries it on a computer. */
export const LITE = /[?&]lite\b/.test(asked) || (media('(pointer: coarse)') && media('(hover: none)'));
/** Whether fingers are in charge right now. Changes when somebody touches the screen or presses a real key. */
export const device = { touch: LITE };
