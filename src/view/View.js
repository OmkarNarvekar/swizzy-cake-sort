/**
 * The renderer contract. Any visual style (3D now, flat comic-book later) implements this.
 * Game rules never touch the renderer; main.js feeds it "beats" from src/game/run.js.
 *
 * @typedef {Object} View
 * @property {(container: HTMLElement) => void} init
 * @property {() => void} reset                          clear board + tray for a new run
 * @property {(beat: object) => Promise<void>} beat      animate one beat (resume/place/transfer/complete/clear/toss/wild/egg/letter/fever/smash/swap/tray/state/over)
 * @property {(beats: object[]) => Promise<void>} play
 * @property {(x:number, y:number) => number|null} trayHit      screen px -> tray slot
 * @property {(src:number|[number,number], canToss?:boolean) => boolean} startDrag   src: tray slot, or a board cell (only good for tossing)
 * @property {(x:number, y:number) => void} dragTo
 * @property {() => ([number,number]|null)} endDrag              cell under the dragged plate
 * @property {(src:number|[number,number]) => void} dropBack
 * @property {() => boolean} overRiver                   is the dragged plate where letting go tosses it?
 * @property {() => {x:number,y:number}} riverPos
 * @property {(x:number, y:number) => ([number,number]|null)} pickCell
 * @property {(cell: [number,number]|null, mode?: 'ok'|'bad'|'pick') => void} highlight
 * @property {(at:[number,number]) => {x:number,y:number}} screenPos   for DOM effects (letters flying to the sign)
 * @property {(who:'oreo'|'pixie') => {x:number,y:number}} catScreenPos
 * @property {(top:number, bottom:number) => void} setInsets           px reserved by the HUD
 * @property {(on:boolean) => void} fever
 * @property {(dt:number) => void} update
 * @property {() => void} render
 */
import { ThreeView } from './three/ThreeView.js';
import { setStyle } from './three/models.js';
export { ThreeView as DefaultView };
/** Build the renderer for an art style ('cel3d' | 'comic'). A future 2D renderer plugs in here. */
export function createView(style) { setStyle(style); return new ThreeView(); }
