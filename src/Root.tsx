import React from 'react';
import {Composition, Still} from 'remotion';
import {Journey, PagePreview} from './pencil/Journey';
import {CoverVertical, ThumbWide} from './pencil/Hook';
import {AvatarFace, AvatarIcon, Banner, Watermark, WordmarkLogo} from './brand/Brand';
import {FILMS, WIDE} from './pencil/plan';
import {LONG} from './stories/current';
import {Book} from './book/Book';
import {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD} from './book/BookLab';
import {DESK_LAB, DESK_LAB_FRAMES, DeskLab} from './book/DeskLab';
import {AMBIENT_LAB_TOTAL, AmbientLab} from './book/AmbientLab';
import {SURFACE_LAB_TOTAL, SurfaceLab} from './book/SurfaceLab';
import {DAY_ONE, DAY_ONE_KOKORO, DAY_ONE_SHORT, DAY_ONE_SHORT_KOKORO, DAY_ONE_YOUTUBE} from './stories/day-one/film';
import {MirrorLab} from './stories/day-one/MirrorLab';
import {MISSING_PIECE, MISSING_PIECE_KOKORO, MISSING_PIECE_SHORT, MISSING_PIECE_SHORT_KOKORO, MISSING_PIECE_YOUTUBE} from './stories/missing-piece/film';
import {NEVER_TOO_LATE, NEVER_TOO_LATE_KOKORO, NEVER_TOO_LATE_SHORT, NEVER_TOO_LATE_SHORT_KOKORO, NEVER_TOO_LATE_SHORT_SPUDS, NEVER_TOO_LATE_YOUTUBE} from './stories/never-too-late/film';
import {TWELVE_NOTES, TWELVE_NOTES_KOKORO, TWELVE_NOTES_SHORT, TWELVE_NOTES_SHORT_KOKORO, TWELVE_NOTES_YOUTUBE} from './stories/twelve-notes/film';
import {NOTE_LAB, NoteLab} from './pencil/NoteLab';
import {BOOK_LAB_TRICKS, BOOK_LAB_TRICKS_LOCKED, BOOK_LAB_TRICKS_TALL} from './pencil/TricksLab';
import {MissingPieceCover, MissingPieceThumb} from './stories/missing-piece/ReleaseArt';
import {DayOneCover, DayOneThumb} from './stories/day-one/ReleaseArt';
import {TwelveNotesCover, TwelveNotesThumb} from './stories/twelve-notes/ReleaseArt';
import {NeverTooLateCover, NeverTooLateThumb} from './stories/never-too-late/ReleaseArt';
import {StillMeCover, StillMeThumb} from './stories/still-me/ReleaseArt';
import {LoveMultipliesCover, LoveMultipliesThumb} from './stories/love-multiplies/ReleaseArt';
import {STILL_ME, STILL_ME_KOKORO, STILL_ME_SHORT_KOKORO, STILL_ME_SHORT_LAURA, STILL_ME_YOUTUBE} from './stories/still-me/film';
import {STILL_ME_MOCKUPS} from './stories/still-me/mockup';
import {ONE_MORE_PLATE, ONE_MORE_PLATE_KOKORO, ONE_MORE_PLATE_COVER, ONE_MORE_PLATE_SHORT_BRIAN, ONE_MORE_PLATE_SHORT_KOKORO, ONE_MORE_PLATE_THUMB, ONE_MORE_PLATE_YOUTUBE} from './stories/one-more-plate/film';
import {LOVE_MULTIPLIES, LOVE_MULTIPLIES_KOKORO, LOVE_MULTIPLIES_SHORT_KOKORO, LOVE_MULTIPLIES_SHORT_KEVIN, LOVE_MULTIPLIES_YOUTUBE} from './stories/love-multiplies/film';
import {Sandbox, SandboxTall, sandboxMetadata} from './book/Sandbox';
import {SANDBOX_DEFAULTS, sandboxSchema} from './book/sandboxSchema';

const even = (n: number) => Math.ceil(n / 2) * 2;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="LaidOff20Years" component={Journey} defaultProps={{variant: 'long' as const}}
      width={1080} height={1920} fps={30} durationInFrames={FILMS.long.TOTAL_FRAMES} />
    <Composition id="LaidOff20YearsWide" component={Journey} defaultProps={{variant: 'wide' as const, layout: 'wide' as const}}
      width={WIDE.w} height={WIDE.h} fps={30} durationInFrames={FILMS.wide.TOTAL_FRAMES} />
    <Composition id="LaidOffShortYouTube" component={Journey} defaultProps={{variant: 'reel' as const, layout: 'tall2k' as const}}
      width={1440} height={2560} fps={30} durationInFrames={FILMS.reel.TOTAL_FRAMES} />
    <Composition id="LaidOffShortReels" component={Journey} defaultProps={{variant: 'reel' as const}}
      width={1080} height={1920} fps={30} durationInFrames={FILMS.reel.TOTAL_FRAMES} />
    <Composition id="LaidOffShort" component={Journey} defaultProps={{variant: 'short' as const}}
      width={1080} height={1920} fps={30} durationInFrames={FILMS.short.TOTAL_FRAMES} />
    <Composition id="MissingPieceWide" component={Book}
      defaultProps={{film: MISSING_PIECE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={MISSING_PIECE.total} />
    <Composition id="MissingPieceKokoro" component={Book}
      defaultProps={{film: MISSING_PIECE_KOKORO, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={MISSING_PIECE_KOKORO.total} />
    <Composition id="MissingPieceYouTube" component={Book}
      defaultProps={{film: MISSING_PIECE_YOUTUBE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={MISSING_PIECE_YOUTUBE.total} />
    <Composition id="MissingPieceShortsLaura" component={Book}
      defaultProps={{film: MISSING_PIECE_SHORT, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={MISSING_PIECE_SHORT.total} />
    <Composition id="MissingPieceShorts" component={Book}
      defaultProps={{film: MISSING_PIECE_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={MISSING_PIECE_SHORT_KOKORO.total} />
    <Composition id="MissingPieceReels" component={Book}
      defaultProps={{film: MISSING_PIECE_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1080} height={1920} fps={30} durationInFrames={MISSING_PIECE_SHORT_KOKORO.total} />
    <Composition id="DayOneWide" component={Book}
      defaultProps={{film: DAY_ONE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={DAY_ONE.total} />
    <Composition id="DayOneKokoro" component={Book}
      defaultProps={{film: DAY_ONE_KOKORO, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={DAY_ONE_KOKORO.total} />
    <Composition id="DayOneYouTube" component={Book}
      defaultProps={{film: DAY_ONE_YOUTUBE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={DAY_ONE_YOUTUBE.total} />
    <Composition id="DayOneShortsKokoro" component={Book}
      defaultProps={{film: DAY_ONE_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={DAY_ONE_SHORT_KOKORO.total} />
    <Composition id="DayOneShortsLiam" component={Book}
      defaultProps={{film: DAY_ONE_SHORT, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={DAY_ONE_SHORT.total} />
    <Composition id="TwelveNotesWide" component={Book}
      defaultProps={{film: TWELVE_NOTES, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={TWELVE_NOTES.total} />
    {Object.entries(STILL_ME_MOCKUPS).map(([k, f]) => (
      <Composition key={k} id={`StillMeMockup-${k}`} component={Book} defaultProps={{film: f}}
        width={2560} height={1440} fps={30} durationInFrames={f.total} />
    ))}
    <Composition id="OneMorePlate" component={Book}
      defaultProps={{film: ONE_MORE_PLATE, outroText: {title: 'One more plate.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={ONE_MORE_PLATE.total} />
    <Composition id="OneMorePlateKokoro" component={Book}
      defaultProps={{film: ONE_MORE_PLATE_KOKORO, outroText: {title: 'One more plate.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={ONE_MORE_PLATE_KOKORO.total} />
    <Composition id="OneMorePlateShortKokoro" component={Book}
      defaultProps={{film: ONE_MORE_PLATE_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'One more plate.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={ONE_MORE_PLATE_SHORT_KOKORO.total} />
    <Composition id="OneMorePlateYoutube" component={Book}
      defaultProps={{film: ONE_MORE_PLATE_YOUTUBE, outroText: {title: 'One more plate.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={ONE_MORE_PLATE_YOUTUBE.total} />
    <Composition id="OneMorePlateThumb" component={Book} defaultProps={{film: ONE_MORE_PLATE_THUMB}}
      width={2560} height={1440} fps={30} durationInFrames={ONE_MORE_PLATE_THUMB.total} />
    <Composition id="OneMorePlateCover" component={Book} defaultProps={{film: ONE_MORE_PLATE_COVER, layout: 'tall' as const}}
      width={1440} height={2560} fps={30} durationInFrames={ONE_MORE_PLATE_COVER.total} />
    <Composition id="OneMorePlateShortsBrian" component={Book}
      defaultProps={{film: ONE_MORE_PLATE_SHORT_BRIAN, layout: 'tall' as const, outroText: {title: 'One more plate.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={ONE_MORE_PLATE_SHORT_BRIAN.total} />
    <Composition id="LoveMultiplies" component={Book}
      defaultProps={{film: LOVE_MULTIPLIES, outroText: {title: 'Love multiplies.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={LOVE_MULTIPLIES.total} />
    <Composition id="LoveMultipliesKokoro" component={Book}
      defaultProps={{film: LOVE_MULTIPLIES_KOKORO, outroText: {title: 'Love multiplies.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={LOVE_MULTIPLIES_KOKORO.total} />
    <Composition id="LoveMultipliesShortKokoro" component={Book}
      defaultProps={{film: LOVE_MULTIPLIES_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Love multiplies.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={LOVE_MULTIPLIES_SHORT_KOKORO.total} />
    <Composition id="LoveMultipliesShortsKevin" component={Book}
      defaultProps={{film: LOVE_MULTIPLIES_SHORT_KEVIN, layout: 'tall' as const, outroText: {title: 'Love multiplies.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={LOVE_MULTIPLIES_SHORT_KEVIN.total} />
    <Composition id="LoveMultipliesYouTube" component={Book}
      defaultProps={{film: LOVE_MULTIPLIES_YOUTUBE, outroText: {title: 'Love multiplies.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={LOVE_MULTIPLIES_YOUTUBE.total} />
    <Composition id="StillMe" component={Book}
      defaultProps={{film: STILL_ME, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={STILL_ME.total} />
    <Composition id="StillMeKokoro" component={Book}
      defaultProps={{film: STILL_ME_KOKORO, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={STILL_ME_KOKORO.total} />
    <Composition id="StillMeShortKokoro" component={Book}
      defaultProps={{film: STILL_ME_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={STILL_ME_SHORT_KOKORO.total} />
    <Composition id="StillMeYouTube" component={Book}
      defaultProps={{film: STILL_ME_YOUTUBE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={STILL_ME_YOUTUBE.total} />
    <Composition id="StillMeShortsLaura" component={Book}
      defaultProps={{film: STILL_ME_SHORT_LAURA, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={STILL_ME_SHORT_LAURA.total} />
    <Composition id="NeverTooLate" component={Book}
      defaultProps={{film: NEVER_TOO_LATE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={NEVER_TOO_LATE.total} />
    <Composition id="NeverTooLateKokoro" component={Book}
      defaultProps={{film: NEVER_TOO_LATE_KOKORO, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={NEVER_TOO_LATE_KOKORO.total} />
    <Composition id="NeverTooLateShortKokoro" component={Book}
      defaultProps={{film: NEVER_TOO_LATE_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={NEVER_TOO_LATE_SHORT_KOKORO.total} />
    <Composition id="NeverTooLateYouTube" component={Book}
      defaultProps={{film: NEVER_TOO_LATE_YOUTUBE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={NEVER_TOO_LATE_YOUTUBE.total} />
    <Composition id="NeverTooLateShortsSpuds" component={Book}
      defaultProps={{film: NEVER_TOO_LATE_SHORT_SPUDS, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={NEVER_TOO_LATE_SHORT_SPUDS.total} />
    <Composition id="NeverTooLateShort" component={Book}
      defaultProps={{film: NEVER_TOO_LATE_SHORT, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={NEVER_TOO_LATE_SHORT.total} />
    <Composition id="TwelveNotesKokoro" component={Book}
      defaultProps={{film: TWELVE_NOTES_KOKORO, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={TWELVE_NOTES_KOKORO.total} />
    <Composition id="TwelveNotesYouTube" component={Book}
      defaultProps={{film: TWELVE_NOTES_YOUTUBE, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={TWELVE_NOTES_YOUTUBE.total} />
    <Composition id="TwelveNotesShortsKokoro" component={Book}
      defaultProps={{film: TWELVE_NOTES_SHORT_KOKORO, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={TWELVE_NOTES_SHORT_KOKORO.total} />
    <Composition id="TwelveNotesShortsBianca" component={Book}
      defaultProps={{film: TWELVE_NOTES_SHORT, layout: 'tall' as const, outroText: {title: 'Keep going.', sub: 'Follow for one reason a day to keep going.'}}}
      width={1440} height={2560} fps={30} durationInFrames={TWELVE_NOTES_SHORT.total} />
    <Still id="DayOneMirrorLab" component={MirrorLab} width={2400} height={640} />
    <Composition id="BookLab" component={Book} defaultProps={{film: BOOK_LAB}}
      width={2560} height={1440} fps={30} durationInFrames={BOOK_LAB.total} />
    <Composition id="BookLabCamera" component={Book} defaultProps={{film: BOOK_LAB_CAMERA, outroText: {title: 'Keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={BOOK_LAB_CAMERA.total} />
    <Composition id="BookLabMood" component={Book} defaultProps={{film: BOOK_LAB_MOOD, outroText: {title: 'Keep going.'}}}
      width={2560} height={1440} fps={30} durationInFrames={BOOK_LAB_MOOD.total} />
    <Composition id="BookLabTricks" component={Book} defaultProps={{film: BOOK_LAB_TRICKS}}
      width={2560} height={1440} fps={30} durationInFrames={BOOK_LAB_TRICKS.total} />
    <Composition id="BookLabTricksTall" component={Book} defaultProps={{film: BOOK_LAB_TRICKS_TALL, layout: 'tall' as const}}
      width={1440} height={2560} fps={30} durationInFrames={BOOK_LAB_TRICKS_TALL.total} />
    <Composition id="BookLabTricksLocked" component={Book} defaultProps={{film: BOOK_LAB_TRICKS_LOCKED}}
      width={2560} height={1440} fps={30} durationInFrames={BOOK_LAB_TRICKS_LOCKED.total} />
    <Composition id="BookLabDesks" component={DeskLab}
      width={2560} height={1440} fps={30} durationInFrames={DESK_LAB.length * DESK_LAB_FRAMES} />
    <Composition id="BookLabAmbient" component={AmbientLab} defaultProps={{layout: 'wide' as const}}
      width={2560} height={1440} fps={30} durationInFrames={AMBIENT_LAB_TOTAL} />
    <Composition id="BookLabAmbientTall" component={AmbientLab} defaultProps={{layout: 'tall' as const}}
      width={1440} height={2560} fps={30} durationInFrames={AMBIENT_LAB_TOTAL} />
    <Composition id="BookLabSurfaces" component={SurfaceLab} defaultProps={{layout: 'wide' as const}}
      width={2560} height={1440} fps={30} durationInFrames={SURFACE_LAB_TOTAL} />
    <Composition id="BookLabSurfacesTall" component={SurfaceLab} defaultProps={{layout: 'tall' as const}}
      width={1440} height={2560} fps={30} durationInFrames={SURFACE_LAB_TOTAL} />
    {/* the sandbox: every visual setting of the book renderer in Studio's props panel (npm run sandbox) */}
    <Composition id="Sandbox" component={Sandbox} schema={sandboxSchema} defaultProps={SANDBOX_DEFAULTS} calculateMetadata={sandboxMetadata}
      width={1920} height={1080} fps={30} durationInFrames={300} />
    <Composition id="SandboxTall" component={SandboxTall} schema={sandboxSchema} defaultProps={SANDBOX_DEFAULTS} calculateMetadata={sandboxMetadata}
      width={1080} height={1920} fps={30} durationInFrames={300} />
    <Still id="DayOneThumb" component={DayOneThumb} width={1280} height={720} />
    <Still id="DayOneCover" component={DayOneCover} width={1080} height={1920} />
    <Still id="MissingPieceThumb" component={MissingPieceThumb} width={1280} height={720} />
    <Still id="MissingPieceCover" component={MissingPieceCover} width={1080} height={1920} />
    <Still id="TwelveNotesThumb" component={TwelveNotesThumb} width={1280} height={720} />
    <Still id="TwelveNotesCover" component={TwelveNotesCover} width={1080} height={1920} />
    <Still id="NeverTooLateThumb" component={NeverTooLateThumb} width={1280} height={720} />
    <Still id="NeverTooLateCover" component={NeverTooLateCover} width={1080} height={1920} />
    <Still id="StillMeThumb" component={StillMeThumb} width={1280} height={720} />
    <Still id="StillMeCover" component={StillMeCover} width={1080} height={1920} />
    <Still id="LoveMultipliesThumb" component={LoveMultipliesThumb} width={1280} height={720} />
    <Still id="LoveMultipliesCover" component={LoveMultipliesCover} width={1080} height={1920} />
    <Still id="NoteLab" component={NoteLab} width={NOTE_LAB.w} height={NOTE_LAB.h} />
    <Still id="CoverVertical" component={CoverVertical} defaultProps={{hook: LONG.hook}} width={1080} height={1920} />
    <Still id="BrandAvatarFace" component={AvatarFace} width={800} height={800} />
    <Still id="BrandAvatarIcon" component={AvatarIcon} width={800} height={800} />
    <Still id="BrandBanner" component={Banner} width={2560} height={1440} />
    <Still id="BrandWordmark" component={WordmarkLogo} width={2000} height={600} />
    <Still id="BrandWatermark" component={Watermark} width={150} height={150} />
    <Still id="ThumbWide" component={ThumbWide} defaultProps={{hook: LONG.hook}} width={1280} height={720} />
    <Composition id="PagePreview" component={PagePreview} defaultProps={{variant: 'long' as const}}
      width={1080} height={even(FILMS.long.WORLD_H)} fps={30} durationInFrames={1} />
    <Composition id="PagePreviewShort" component={PagePreview} defaultProps={{variant: 'short' as const}}
      width={1080} height={even(FILMS.short.WORLD_H)} fps={30} durationInFrames={1} />
  </>
);
