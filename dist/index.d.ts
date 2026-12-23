export { JELLY_BOTS, PLUSH } from './toys.js';
type Point = readonly [number, number];
type EyeKind = 'single' | 'pair' | 'line' | 'happy' | 'round' | 'wink' | 'tall' | 'sleepy' | 'dots';
type Visor = readonly [number, number, number, number, number];
export type Robot = {
    name: string;
    color: string;
    body: string;
    inset?: string;
    c: Point;
    visor: Visor;
    eyes: EyeKind;
    dots?: Point;
    alt?: string;
    back?: string;
    backDeco?: string;
    deco?: string;
    pill?: readonly [number, number, number, number, number?];
    slot?: readonly [number, number, number, number];
    bar?: readonly [number, number, number, number, number];
    screws?: readonly Point[];
    classic?: boolean;
    /** Use a stitched face instead of a visor, with this thread colour. */
    plushInk?: string;
};
export declare const ANIMALS: readonly Robot[];
export declare const ORIGINALS: readonly Robot[];
export declare const SPECIALS: readonly Robot[];
export declare const ROBOTS: readonly Robot[];
export declare const PEOPLE: readonly Robot[];
export declare const MASCOTS: readonly Robot[];
export declare function robotFor(name: string): Robot;
type RobotSvgOptions = {
    size?: number;
    idPrefix?: string;
    motion?: 'off' | 'hover';
    title?: string;
};
export declare function robotSvg(nameOrRobot: string | Robot, opts?: RobotSvgOptions): string;
