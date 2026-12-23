import { StyleSheet, View } from 'react-native';

import { colors } from '../../constants/theme';
import {
  getGridLinePositions,
  type CameraGridMode,
} from '../../utils/cameraFeatures';

type CameraGridOverlayProps = {
  mode: CameraGridMode;
};

export function CameraGridOverlay({ mode }: CameraGridOverlayProps) {
  if (mode === 'off') {
    return null;
  }

  const { vertical, horizontal } = getGridLinePositions(mode);

  return (
    <View pointerEvents="none" style={styles.layer}>
      {vertical.map((fraction) => (
        <View
          key={`v-${fraction}`}
          style={[
            styles.verticalLine,
            { left: `${fraction * 100}%` },
          ]}
        />
      ))}

      {horizontal.map((fraction) => (
        <View
          key={`h-${fraction}`}
          style={[
            styles.horizontalLine,
            { top: `${fraction * 100}%` },
          ]}
        />
      ))}

      {mode === 'crosshair' ? (
        <View style={styles.reticleRing}>
          <View style={styles.reticleDot} />
        </View>
      ) : null}
    </View>
  );
}

const LINE_COLOR = 'rgba(244, 239, 230, 0.55)';
const LINE_SHADOW = 'rgba(22, 20, 18, 0.45)';

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  verticalLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: LINE_COLOR,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: LINE_SHADOW,
  },
  horizontalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: LINE_COLOR,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE_SHADOW,
  },
  reticleRing: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 34,
    height: 34,
    marginTop: -17,
    marginLeft: -17,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: LINE_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
});
