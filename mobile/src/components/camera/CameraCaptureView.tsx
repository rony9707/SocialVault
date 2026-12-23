import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  borderWidths,
  colors,
  fonts,
  radii,
  spacing,
  typeScale,
} from '../../constants/theme';
import { useCameraRoll } from '../../context/CameraRollContext';
import { useResponsive } from '../../hooks/useResponsive';
import {
  cycleFlashMode,
  formatFrameCode,
  getFlashLabel,
  toggleCameraFacing,
  type CameraFacing,
  type CameraFlashOption,
  type CapturedShot,
} from '../../utils/cameraAccess';
import { Button } from '../ui/Button';
import {
  FilmStrip,
  HardShadowFrame,
  StampBadge,
} from '../ui/PrintElements';
import { StateView } from '../ui/StateView';

type PendingShot = {
  uri: string;
  width: number;
  height: number;
  frameCode: string;
  capturedAt: number;
};

type CameraCaptureViewProps = {
  onClose: () => void;
};

function ViewfinderCorners({ color = colors.filmText }: { color?: string }) {
  const shared = { borderColor: color };
  return (
    <View pointerEvents="none" style={styles.cornersLayer}>
      <View style={[styles.corner, styles.cornerTL, shared]} />
      <View style={[styles.corner, styles.cornerTR, shared]} />
      <View style={[styles.corner, styles.cornerBL, shared]} />
      <View style={[styles.corner, styles.cornerBR, shared]} />
    </View>
  );
}

export function CameraCaptureView({ onClose }: CameraCaptureViewProps) {
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  const [facing, setFacing] = useState<CameraFacing>('back');
  const [flash, setFlash] = useState<CameraFlashOption>('off');
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);

  const [pendingShot, setPendingShot] = useState<PendingShot | null>(null);
  const [selectedShot, setSelectedShot] = useState<CapturedShot | null>(null);
  const { shots, nextFrameNumber, keepShot, removeShot } = useCameraRoll();

  const { gutter, isCompact, isShortHeight, contentMaxWidth } = useResponsive();
  const insets = useSafeAreaInsets();

  const canToggleFlash = Platform.OS !== 'web' && facing === 'back';
  const activePreview = pendingShot ?? selectedShot;
  const isPendingPreview = pendingShot !== null;

  const handleCapture = async () => {
    if (!cameraRef.current || !cameraReady || capturing) return;

    setCapturing(true);
    setCaptureError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
      });

      if (!photo?.uri) {
        throw new Error('The camera did not return an image.');
      }

      const nextFrame = formatFrameCode(nextFrameNumber);
      setPendingShot({
        uri: photo.uri,
        width: photo.width,
        height: photo.height,
        frameCode: nextFrame,
        capturedAt: Date.now(),
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not capture a photo. Please try again.';
      setCaptureError(message);
    } finally {
      setCapturing(false);
    }
  };

  const handleKeepShot = () => {
    if (!pendingShot) return;
    keepShot({
      uri: pendingShot.uri,
      width: pendingShot.width,
      height: pendingShot.height,
      capturedAt: pendingShot.capturedAt,
    });
    setPendingShot(null);
  };

  const handleDiscardShot = () => {
    setPendingShot(null);
    setSelectedShot(null);
  };

  const handleRemoveSavedShot = (id: string) => {
    removeShot(id);
    if (selectedShot?.id === id) {
      setSelectedShot(null);
    }
  };

  const handleFlipCamera = () => {
    setFacing((current) => toggleCameraFacing(current));
    setCaptureError(null);
  };

  const handleCycleFlash = () => {
    if (!canToggleFlash) return;
    setFlash((current) => cycleFlashMode(current));
  };

  const handleRetryCamera = () => {
    setMountError(null);
    setCaptureError(null);
    setCameraReady(false);
    setCameraKey((value) => value + 1);
  };

  const handleOpenSettings = () => {
    void Linking.openSettings();
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.safePaper} edges={['top', 'right', 'bottom', 'left']}>
        <StateView loading message="Preparing viewfinder…" />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    const canAskAgain = permission.canAskAgain !== false;
    const isWeb = Platform.OS === 'web';

    return (
      <SafeAreaView style={styles.safePaper} edges={['top', 'right', 'bottom', 'left']}>
        <StateView
          title="Camera access needed"
          message={
            canAskAgain
              ? 'Grant camera access to capture photos directly inside your signed-in SocialVault session.'
              : isWeb
                ? 'Camera access is blocked by your browser. Allow camera permission in site settings, then reload or try again.'
                : 'Camera access is disabled for SocialVault. Enable it in your device settings to use the camera.'
          }
          actionLabel={
            canAskAgain || isWeb ? 'Grant camera access' : 'Open settings'
          }
          onAction={
            canAskAgain || isWeb
              ? () => void requestPermission()
              : handleOpenSettings
          }
          secondaryLabel="Back to profile"
          onSecondary={onClose}
        />
      </SafeAreaView>
    );
  }

  if (mountError) {
    return (
      <SafeAreaView style={styles.safePaper} edges={['top', 'right', 'bottom', 'left']}>
        <StateView
          title="Camera unavailable"
          message={mountError}
          actionLabel="Try again"
          onAction={handleRetryCamera}
          secondaryLabel="Back to profile"
          onSecondary={onClose}
        />
      </SafeAreaView>
    );
  }

  if (activePreview) {
    return (
      <SafeAreaView style={styles.safePaper} edges={['top', 'right', 'left']}>
        <FilmStrip
          compact
          code={`SV-400 · FRAME ${activePreview.frameCode} · ${
            isPendingPreview ? 'REVIEW' : 'SESSION ROLL'
          }`}
        />

        <View style={[styles.previewHeader, { paddingHorizontal: gutter }]}>
          <View style={[styles.headerInner, { maxWidth: contentMaxWidth }]}>
            <StampBadge
              label={isPendingPreview ? 'Captured' : 'Saved in session'}
              tone={isPendingPreview ? 'amber' : 'pine'}
              dot
            />
            <Button
              label={isPendingPreview ? 'Retake' : 'Back to camera'}
              variant="secondary"
              size="sm"
              onPress={handleDiscardShot}
            />
          </View>
        </View>

        <ScrollView
          style={styles.previewScroll}
          contentContainerStyle={[
            styles.previewStage,
            isShortHeight && styles.previewStageShort,
            {
              paddingHorizontal: gutter,
              paddingBottom: insets.bottom + (isShortHeight ? spacing.md : spacing.lg),
            },
          ]}
          showsVerticalScrollIndicator
        >
          <HardShadowFrame
            offset={isCompact ? 4 : 6}
            backgroundColor={colors.surface}
            style={styles.previewFrameWrap}
            contentStyle={styles.previewFrameContent}
          >
            <View
              style={[
                styles.previewImageWell,
                isShortHeight && styles.previewImageWellShort,
              ]}
            >
              <Image
                source={{ uri: activePreview.uri }}
                style={styles.previewImage}
                resizeMode="contain"
                accessibilityLabel={`Captured frame ${activePreview.frameCode}`}
              />
            </View>

            <View style={styles.previewMeta}>
              <Text style={styles.previewFrameLabel}>
                FRAME {activePreview.frameCode}
              </Text>
              <Text style={styles.previewDimensions}>
                {activePreview.width} × {activePreview.height}
              </Text>
            </View>
          </HardShadowFrame>

          <Text style={styles.previewHint}>
            Kept shots stay in memory while you are signed in, including when you go back. Signing out or closing the app clears them.
          </Text>

          <View
            style={[
              styles.previewActions,
              isCompact && styles.previewActionsStacked,
            ]}
          >
            {isPendingPreview ? (
              <>
                <Button
                  label="Retake"
                  variant="secondary"
                  fullWidth={isCompact}
                  onPress={handleDiscardShot}
                  style={!isCompact && styles.previewActionButton}
                />
                <Button
                  label="Keep shot"
                  variant="primary"
                  fullWidth={isCompact}
                  onPress={handleKeepShot}
                  style={!isCompact && styles.previewActionButton}
                />
              </>
            ) : (
              <>
                <Button
                  label="Remove"
                  variant="danger"
                  fullWidth={isCompact}
                  onPress={() => {
                    if (selectedShot) {
                      handleRemoveSavedShot(selectedShot.id);
                    }
                  }}
                  style={!isCompact && styles.previewActionButton}
                />
                <Button
                  label="Back to camera"
                  variant="ink"
                  fullWidth={isCompact}
                  onPress={() => setSelectedShot(null)}
                  style={!isCompact && styles.previewActionButton}
                />
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeDark} edges={['top', 'right', 'left']}>
      <FilmStrip compact code="SV-400 · LIVE SHUTTER · SIGNED IN" />

      <View style={[styles.cameraHeader, { paddingHorizontal: gutter }]}>
        <View style={[styles.headerInner, { maxWidth: contentMaxWidth }]}>
          <Button label="Back" variant="secondary" size="sm" onPress={onClose} />

          <View style={styles.cameraStatus}>
            <View
              style={[
                styles.liveDot,
                cameraReady ? styles.liveDotReady : styles.liveDotWarming,
              ]}
            />
            <Text style={styles.cameraStatusText}>
              {cameraReady ? `FRAME ${formatFrameCode(nextFrameNumber)}` : 'WARMING UP'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.viewfinderWrap}>
        <CameraView
          key={cameraKey}
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          flash={canToggleFlash ? flash : 'off'}
          mode="picture"
          active={isFocused}
          mirror={facing === 'front'}
          animateShutter
          onCameraReady={() => setCameraReady(true)}
          onMountError={(event) => {
            setCameraReady(false);
            setMountError(
              event.message || 'Unable to start the camera on this device.',
            );
          }}
        />

        <ViewfinderCorners />

        {!cameraReady ? (
          <View pointerEvents="none" style={styles.warmingOverlay}>
            <ActivityIndicator color={colors.filmText} size="small" />
            <Text style={styles.warmingText}>INITIALIZING OPTICS…</Text>
          </View>
        ) : null}

        {captureError ? (
          <View style={styles.captureErrorBanner}>
            <Text style={styles.captureErrorText}>{captureError}</Text>
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.controlsDock,
          {
            paddingHorizontal: gutter,
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        {shots.length > 0 ? (
          <View style={[styles.rollStripWrap, { maxWidth: contentMaxWidth }]}>
            <Text style={styles.rollLabel}>
              SESSION ROLL ({shots.length}) · KEPT IN MEMORY
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rollRow}
            >
              {shots.map((shot) => (
                <Pressable
                  key={shot.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Inspect frame ${shot.frameCode}`}
                  onPress={() => setSelectedShot(shot)}
                  style={styles.thumbFrame}
                >
                  <Image
                    source={{ uri: shot.uri }}
                    style={styles.thumbImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.thumbCode}>{shot.frameCode}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={[styles.controlsRow, { maxWidth: contentMaxWidth }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${facing === 'back' ? 'front' : 'back'} camera`}
            onPress={handleFlipCamera}
            disabled={capturing}
            style={({ pressed }) => [
              styles.toolButton,
              pressed && styles.toolButtonPressed,
              capturing && styles.controlDisabled,
            ]}
          >
            <Text style={styles.toolButtonLabel}>
              {facing === 'back' ? 'Back' : 'Front'}
            </Text>
            <Text style={styles.toolButtonSub}>FLIP</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            accessibilityState={{ disabled: !cameraReady || capturing, busy: capturing }}
            onPress={() => void handleCapture()}
            disabled={!cameraReady || capturing}
            style={({ pressed }) => [
              styles.shutterOuter,
              (!cameraReady || capturing) && styles.controlDisabled,
              pressed && cameraReady && !capturing && styles.shutterOuterPressed,
            ]}
          >
            <View style={styles.shutterInner}>
              {capturing ? (
                <ActivityIndicator color={colors.filmText} size="small" />
              ) : null}
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              canToggleFlash ? getFlashLabel(flash) : 'Flash unavailable'
            }
            accessibilityState={{ disabled: !canToggleFlash || capturing }}
            onPress={handleCycleFlash}
            disabled={!canToggleFlash || capturing}
            style={({ pressed }) => [
              styles.toolButton,
              pressed && canToggleFlash && styles.toolButtonPressed,
              (!canToggleFlash || capturing) && styles.controlDisabled,
            ]}
          >
            <Text style={styles.toolButtonLabel}>
              {canToggleFlash ? flash.toUpperCase() : 'N/A'}
            </Text>
            <Text style={styles.toolButtonSub}>FLASH</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safePaper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeDark: {
    flex: 1,
    backgroundColor: colors.film,
  },
  cameraHeader: {
    backgroundColor: colors.film,
    borderBottomWidth: borderWidths.hairline,
    borderBottomColor: colors.filmEdge,
    paddingVertical: spacing.sm + 2,
  },
  previewHeader: {
    backgroundColor: colors.surface,
    borderBottomWidth: borderWidths.heavy,
    borderBottomColor: colors.ink,
    paddingVertical: spacing.sm + 2,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cameraStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.filmSurface,
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveDotReady: {
    backgroundColor: colors.primary,
  },
  liveDotWarming: {
    backgroundColor: colors.amber,
  },
  cameraStatusText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  viewfinderWrap: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#0D0C0A',
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  cornersLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    margin: spacing.lg,
  },
  corner: {
    position: 'absolute',
    width: 22,
    height: 22,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: borderWidths.heavy,
    borderLeftWidth: borderWidths.heavy,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: borderWidths.heavy,
    borderRightWidth: borderWidths.heavy,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: borderWidths.heavy,
    borderLeftWidth: borderWidths.heavy,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: borderWidths.heavy,
    borderRightWidth: borderWidths.heavy,
  },
  warmingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(27, 25, 22, 0.55)',
  },
  warmingText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  captureErrorBanner: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: colors.dangerBg,
    borderWidth: borderWidths.ink,
    borderColor: colors.dangerBorder,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  captureErrorText: {
    color: colors.dangerText,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
    textAlign: 'center',
  },
  controlsDock: {
    backgroundColor: colors.film,
    borderTopWidth: borderWidths.heavy,
    borderTopColor: colors.filmEdge,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  rollStripWrap: {
    width: '100%',
    alignSelf: 'center',
    gap: spacing.xs,
  },
  rollLabel: {
    color: colors.filmMuted,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  rollRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  thumbFrame: {
    width: 54,
    backgroundColor: colors.surface,
    borderWidth: borderWidths.ink,
    borderColor: colors.ink,
    borderRadius: radii.xs,
    padding: 3,
    gap: 2,
    alignItems: 'center',
  },
  thumbImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.filmSurface,
  },
  thumbCode: {
    color: colors.primaryText,
    fontFamily: fonts.mono,
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  controlsRow: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: spacing.md,
  },
  toolButton: {
    minWidth: 78,
    backgroundColor: colors.filmSurface,
    borderWidth: borderWidths.ink,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  toolButtonPressed: {
    backgroundColor: colors.inkSoft,
  },
  toolButtonLabel: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  toolButtonSub: {
    color: colors.filmMuted,
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.1,
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: colors.filmText,
    backgroundColor: colors.filmSurface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
  },
  shutterOuterPressed: {
    transform: [{ scale: 0.94 }],
  },
  shutterInner: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
    borderWidth: borderWidths.ink,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDisabled: {
    opacity: 0.45,
  },
  previewScroll: {
    flex: 1,
  },
  previewStage: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  previewStageShort: {
    paddingTop: spacing.md,
    gap: spacing.sm + 2,
  },
  previewFrameWrap: {
    width: '100%',
    maxWidth: 520,
  },
  previewFrameContent: {
    padding: spacing.sm + 2,
    gap: spacing.sm,
  },
  previewImageWell: {
    width: '100%',
    aspectRatio: 3 / 4,
    maxHeight: 460,
    backgroundColor: colors.film,
    borderWidth: borderWidths.ink,
    borderColor: colors.ink,
    overflow: 'hidden',
  },
  previewImageWellShort: {
    aspectRatio: 4 / 3,
    maxHeight: 240,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  previewFrameLabel: {
    color: colors.primaryText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.label,
  },
  previewDimensions: {
    color: colors.textSubtle,
    fontFamily: fonts.mono,
    ...typeScale.micro,
  },
  previewHint: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    ...typeScale.bodySmall,
    textAlign: 'center',
    maxWidth: 420,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: spacing.md,
    width: '100%',
    maxWidth: 420,
  },
  previewActionsStacked: {
    flexDirection: 'column',
    gap: spacing.sm,
  },
  previewActionButton: {
    flex: 1,
  },
});
