import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  addShotToRoll,
  createEmptyCameraRoll,
  cycleFlashMode,
  formatFrameCode,
  getCameraAccessState,
  getFlashLabel,
  removeShotFromRoll,
  toggleCameraFacing,
} from '../utils/cameraAccess';

describe('getCameraAccessState', () => {
  it('returns loading while Clerk auth state is not yet loaded', () => {
    assert.equal(
      getCameraAccessState({ isLoaded: false, isSignedIn: false }),
      'loading',
    );
    assert.equal(
      getCameraAccessState({ isLoaded: false, isSignedIn: true }),
      'loading',
    );
  });

  it('returns unauthorized when loaded and user is signed out', () => {
    assert.equal(
      getCameraAccessState({ isLoaded: true, isSignedIn: false }),
      'unauthorized',
    );
    assert.equal(
      getCameraAccessState({ isLoaded: true, isSignedIn: undefined }),
      'unauthorized',
    );
  });

  it('returns authorized only when loaded and user is signed in', () => {
    assert.equal(
      getCameraAccessState({ isLoaded: true, isSignedIn: true }),
      'authorized',
    );
  });
});

describe('camera control helpers', () => {
  it('toggles between back and front camera facing', () => {
    assert.equal(toggleCameraFacing('back'), 'front');
    assert.equal(toggleCameraFacing('front'), 'back');
  });

  it('cycles flash modes in order off -> auto -> on -> off', () => {
    assert.equal(cycleFlashMode('off'), 'auto');
    assert.equal(cycleFlashMode('auto'), 'on');
    assert.equal(cycleFlashMode('on'), 'off');
  });

  it('returns readable labels for flash modes', () => {
    assert.equal(getFlashLabel('off'), 'Flash: Off');
    assert.equal(getFlashLabel('auto'), 'Flash: Auto');
    assert.equal(getFlashLabel('on'), 'Flash: On');
  });

  it('formats frame numbers with leading zero and A suffix', () => {
    assert.equal(formatFrameCode(0), '01A');
    assert.equal(formatFrameCode(1), '01A');
    assert.equal(formatFrameCode(9), '09A');
    assert.equal(formatFrameCode(12), '12A');
  });
});

describe('session camera roll state', () => {
  it('assigns monotonic frame codes and never duplicates after deleting a shot', () => {
    let roll = createEmptyCameraRoll();

    const first = addShotToRoll(roll, {
      uri: 'file:///1.jpg',
      width: 1000,
      height: 1333,
      capturedAt: 100,
    });
    roll = first.state;
    assert.equal(first.shot.frameCode, '01A');

    const second = addShotToRoll(roll, {
      uri: 'file:///2.jpg',
      width: 1000,
      height: 1333,
      capturedAt: 200,
    });
    roll = second.state;
    assert.equal(second.shot.frameCode, '02A');

    // Delete the first shot; next frame must still advance to 03A instead of reusing 02A.
    roll = removeShotFromRoll(roll, first.shot.id);
    assert.equal(roll.shots.length, 1);
    assert.equal(roll.shots[0].frameCode, '02A');

    const third = addShotToRoll(roll, {
      uri: 'file:///3.jpg',
      width: 1000,
      height: 1333,
      capturedAt: 300,
    });
    roll = third.state;
    assert.equal(third.shot.frameCode, '03A');

    const codes = roll.shots.map((shot) => shot.frameCode);
    assert.equal(new Set(codes).size, codes.length);
    assert.deepEqual(codes, ['03A', '02A']);
  });
});
