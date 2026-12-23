import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  type ImageStyle,
  type LayoutChangeEvent,
  type ViewStyle,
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
  formatFrameCode,
  getFlashLabel,
  toggleCameraFacing,
  type CameraFacing,
  type CameraFlashOption,
  type CapturedShot,
} from '../../utils/cameraAccess';
import {
  cycleAspectRatio,
  cycleFlashForFacing,
  cycleGridMode,
  cycleTimerSeconds,
  findUltraWideLensId,
  formatShotTimestamp,
  formatZoomLabel,
  getAspectMaskInsets,
  getAvailableFlashModes,
  getFilterPreset,
  getFlashShortLabel,
  getReviewFrameAspectRatio,
  getTimerShortLabel,
  shouldTriggerScreenFlash,
  type CameraAspectRatio,
  type CameraFilterId,
  type CameraGridMode,
  type CameraTimerSeconds,
} from '../../utils/cameraFeatures';
import { Button } from '../ui/Button';
import {
  FilmStrip,
  HardShadowFrame,
  StampBadge,
} from '../ui/PrintElements';
import { StateView } from '../ui/StateView';
import { CameraFilterOverlay } from './CameraFilterOverlay';
import { CameraFilterStrip } from './CameraFilterStrip';
import { CameraGridOverlay } from './CameraGridOverlay';
import { CameraQuickSettings } from './CameraQuickSettings';
import { CameraZoomBar } from './CameraZoomBar';

type PendingShot = {
  uri: string;
  width: number;
  height: number;
  frameCode: string;
  capturedAt: number;
  aspectRatio: CameraAspectRatio;
  filterId: CameraFilterId;
  zoomLabel: string;
  mirrored: boolean;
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

/**
 * On web, CSS `filter` is applied ONCE on a wrapper `<View>` rather than on
 * `<Image>` directly (react-native-web 0.21 applies `style.filter` to both the
 * outer View and inner background layer of `<Image>`, which would double-apply
 * contrast/brightness/sepia).
 */
function getWebFilterWrapperStyle(
  filterId: CameraFilterId | undefined,
): ViewStyle | undefined {
  if (Platform.OS !== 'web') return undefined;
  const preset = getFilterPreset(filterId);
  if (preset.cssFilter === 'none') return undefined;
  return { filter: preset.cssFilter } as unknown as ViewStyle;
}

/**
 * On Android (API 31+ ColorMatrixColorFilter) and iOS (CoreImage), React Native
 * 0.88 applies `FilterFunction[]` directly to `<Image>` pixels.
 */
function getNativeImageFilterStyle(
  filterId: CameraFilterId | undefined,
): ImageStyle | undefined {
  if (Platform.OS === 'web') return undefined;
  const preset = getFilterPreset(filterId);
  if (preset.nativeFilter.length === 0) return undefined;
  return { filter: preset.nativeFilter };
}

export function CameraCaptureView({ onClose }: CameraCaptureViewProps) {
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flashPulseRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [facing, setFacing] = useState<CameraFacing>('back');
  const [flash, setFlash] = useState<CameraFlashOption>('off');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [gridMode, setGridMode] = useState<CameraGridMode>('off');
  const [aspectRatio, setAspectRatio] = useState<CameraAspectRatio>('4:3');
  const [timerSeconds, setTimerSeconds] = useState<CameraTimerSeconds>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [zoom, setZoom] = useState(0);
  const [ultraWideLensId, setUltraWideLensId] = useState<string | null>(null);
  const [usingUltraWide, setUsingUltraWide] = useState(false);
  const [filterId, setFilterId] = useState<CameraFilterId>('original');
  const [mirrorFront, setMirrorFront] = useState(true);
  const [shutterSound, setShutterSound] = useState(true);
  const [afLocked, setAfLocked] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rollOpen, setRollOpen] = useState(true);
  const [screenFlashActive, setScreenFlashActive] = useState(false);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });

  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);

  const [pendingShot, setPendingShot] = useState<PendingShot | null>(null);
  const [selectedShot, setSelectedShot] = useState<CapturedShot | null>(null);
  const { shots, nextFrameNumber, keepShot, removeShot } = useCameraRoll();

  const { gutter, isCompact, isLandscape, isShortHeight, contentMaxWidth } =
    useResponsive();
  const insets = useSafeAreaInsets();

  const isSideLayout = isShortHeight || isLandscape;

  const availableFlashModes = getAvailableFlashModes(facing, Platform.OS);
  const canToggleFlash = availableFlashModes.length > 1;
  const effectiveFlash: CameraFlashOption = availableFlashModes.includes(flash)
    ? flash
    : 'off';
  const effectiveTorch = Platform.OS !== 'web' && facing === 'back' && torchEnabled;
  const currentZoomLabel = formatZoomLabel(zoom, { usingUltraWide });
  const activeFilter = getFilterPreset(filterId);

  const activePreview = pendingShot ?? selectedShot;
  const isPendingPreview = pendingShot !== null;
  const activeSettingsCount =
    (gridMode !== 'off' ? 1 : 0) +
    (aspectRatio !== '4:3' ? 1 : 0) +
    (timerSeconds > 0 ? 1 : 0) +
    (effectiveTorch ? 1 : 0) +
    (afLocked && Platform.OS === 'ios' ? 1 : 0) +
    (!shutterSound && Platform.OS !== 'web' ? 1 : 0);

  const maskInsets = getAspectMaskInsets(
    frameSize.width,
    frameSize.height,
    aspectRatio,
  );

  const cancelTimerHandle = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancelFlashHandle = useCallback(() => {
    if (flashPulseRef.current) {
      clearTimeout(flashPulseRef.current);
      flashPulseRef.current = null;
    }
  }, []);

  const clearTimer = useCallback(() => {
    cancelTimerHandle();
    setCountdown(null);
  }, [cancelTimerHandle]);

  const clearFlashPulse = useCallback(() => {
    cancelFlashHandle();
    setScreenFlashActive(false);
  }, [cancelFlashHandle]);

  useEffect(() => {
    if (!isFocused) {
      cancelTimerHandle();
      cancelFlashHandle();
    }
    return () => {
      cancelTimerHandle();
      cancelFlashHandle();
    };
  }, [isFocused, cancelTimerHandle, cancelFlashHandle]);

  const visibleCountdown = isFocused ? countdown : null;
  const visibleScreenFlash = isFocused && screenFlashActive;

  // Discover ultra-wide lens on iOS back camera for true UW support.
  useEffect(() => {
    let cancelled = false;
    if (!cameraReady || Platform.OS !== 'ios' || facing !== 'back') {
      return undefined;
    }

    const loadLenses = async () => {
      try {
        const lenses = await cameraRef.current?.getAvailableLensesAsync?.();
        if (!cancelled && Array.isArray(lenses)) {
          setUltraWideLensId(findUltraWideLensId(lenses));
        }
      } catch {
        if (!cancelled) {
          setUltraWideLensId(null);
        }
      }
    };

    void loadLenses();
    return () => {
      cancelled = true;
    };
  }, [cameraReady, facing]);

  const executeCapture = useCallback(async () => {
    if (!cameraRef.current || !cameraReady || capturing) return;

    const useScreenFlashPulse = shouldTriggerScreenFlash(facing, effectiveFlash);
    setCapturing(true);
    setCaptureError(null);

    try {
      if (useScreenFlashPulse) {
        setScreenFlashActive(true);
        await new Promise<void>((resolve) => {
          flashPulseRef.current = setTimeout(resolve, 220);
        });
      }

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        ...(Platform.OS !== 'web' ? { shutterSound } : {}),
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
        aspectRatio,
        filterId,
        zoomLabel: currentZoomLabel,
        mirrored: facing === 'front' ? (Platform.OS === 'web' ? true : mirrorFront) : false,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not capture a photo. Please try again.';
      setCaptureError(message);
    } finally {
      clearFlashPulse();
      setCapturing(false);
    }
  }, [
    aspectRatio,
    cameraReady,
    capturing,
    clearFlashPulse,
    currentZoomLabel,
    effectiveFlash,
    facing,
    filterId,
    mirrorFront,
    nextFrameNumber,
    shutterSound,
  ]);

  const handleShutterPress = () => {
    if (!cameraReady || capturing) return;

    if (timerRef.current !== null) {
      clearTimer();
      return;
    }

    if (countdown !== null) {
      setCountdown(null);
    }

    if (timerSeconds === 0) {
      void executeCapture();
      return;
    }

    let remaining = timerSeconds;
    setCountdown(remaining);
    timerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearTimer();
        void executeCapture();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleKeepShot = () => {
    if (!pendingShot) return;
    keepShot({
      uri: pendingShot.uri,
      width: pendingShot.width,
      height: pendingShot.height,
      capturedAt: pendingShot.capturedAt,
      aspectRatio: pendingShot.aspectRatio,
      filterId: pendingShot.filterId,
      zoomLabel: pendingShot.zoomLabel,
      mirrored: pendingShot.mirrored,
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
    clearTimer();
    const nextFacing = toggleCameraFacing(facing);
    setFacing(nextFacing);
    setFlash('off');
    if (nextFacing === 'front') {
      setTorchEnabled(false);
      setUsingUltraWide(false);
      setUltraWideLensId(null);
    }
    setZoom(0);
    setCaptureError(null);
  };

  const handleCycleFlash = () => {
    if (!canToggleFlash) return;
    setFlash((current) => cycleFlashForFacing(current, facing, Platform.OS));
  };

  const handleCycleGrid = () => {
    setGridMode((current) => cycleGridMode(current));
  };

  const handleCycleRatio = () => {
    setAspectRatio((current) => cycleAspectRatio(current));
  };

  const handleCycleTimer = () => {
    clearTimer();
    setTimerSeconds((current) => cycleTimerSeconds(current));
  };

  const handleChangeZoom = (nextZoom: number, useUltraWide = false) => {
    setZoom(nextZoom);
    setUsingUltraWide(useUltraWide && Boolean(ultraWideLensId));
  };

  const handleViewfinderLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setFrameSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  const handleRetryCamera = () => {
    clearTimer();
    setMountError(null);
    setCaptureError(null);
    setCameraReady(false);
    setCameraKey((value) => value + 1);
  };

  const handleOpenSettings = () => {
    void Linking.openSettings();
  };

  const handleBack = () => {
    clearTimer();
    clearFlashPulse();
    onClose();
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
    const previewFilterId = activePreview.filterId ?? 'original';
    const previewFilter = getFilterPreset(previewFilterId);
    const previewRatio = activePreview.aspectRatio ?? '4:3';
    const previewTime = formatShotTimestamp(activePreview.capturedAt);
    const reviewAspectRatio = getReviewFrameAspectRatio(
      previewRatio,
      activePreview.width,
      activePreview.height,
    );
    const maxPreviewHeight = isShortHeight ? 240 : 440;
    const maxPreviewWidth = Math.round(maxPreviewHeight * reviewAspectRatio);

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
                { aspectRatio: reviewAspectRatio, maxWidth: maxPreviewWidth },
              ]}
            >
              <View
                style={[
                  styles.previewFilterLayer,
                  getWebFilterWrapperStyle(previewFilterId),
                ]}
              >
                <Image
                  source={{ uri: activePreview.uri }}
                  style={[
                    styles.previewImage,
                    getNativeImageFilterStyle(previewFilterId),
                  ]}
                  resizeMode="cover"
                  accessibilityLabel={`Captured frame ${activePreview.frameCode}`}
                />
              </View>
              <CameraFilterOverlay filterId={previewFilterId} showVignette />
            </View>

            <View style={styles.previewMeta}>
              <Text style={styles.previewFrameLabel}>
                FRAME {activePreview.frameCode}
              </Text>
              <Text style={styles.previewDimensions}>
                {activePreview.width} × {activePreview.height}
              </Text>
            </View>

            <View style={styles.metaChipRow}>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{previewRatio}</Text>
              </View>
              <View
                style={[
                  styles.metaChip,
                  previewFilterId !== 'original' && styles.metaChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.metaChipText,
                    previewFilterId !== 'original' && styles.metaChipTextActive,
                  ]}
                >
                  {previewFilter.label.toUpperCase()}
                </Text>
              </View>
              {activePreview.zoomLabel && activePreview.zoomLabel !== '0%' ? (
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>
                    ZOOM {activePreview.zoomLabel}
                  </Text>
                </View>
              ) : null}
              {activePreview.mirrored ? (
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>MIRRORED</Text>
                </View>
              ) : null}
              {previewTime ? (
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>{previewTime}</Text>
                </View>
              ) : null}
            </View>
          </HardShadowFrame>

          {isPendingPreview ? (
            <View style={styles.previewFilterWrap}>
              <Text style={styles.previewFilterLabel}>FILM FILTER</Text>
              <CameraFilterStrip
                selected={previewFilterId}
                variant="light"
                onSelect={(nextFilter) =>
                  setPendingShot((current) =>
                    current ? { ...current, filterId: nextFilter } : null,
                  )
                }
              />
            </View>
          ) : null}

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

  const cameraFlashProp = Platform.OS === 'web' ? 'off' : effectiveFlash;

  const flipButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${facing === 'back' ? 'front' : 'back'} camera`}
      onPress={handleFlipCamera}
      disabled={capturing}
      style={({ pressed }) => [
        styles.toolButton,
        isSideLayout && styles.toolButtonRail,
        pressed && styles.toolButtonPressed,
        capturing && styles.controlDisabled,
      ]}
    >
      <Text style={styles.toolButtonLabel}>
        {facing === 'back' ? 'Back' : 'Front'}
      </Text>
      <Text style={styles.toolButtonSub}>FLIP</Text>
    </Pressable>
  );

  const shutterButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        visibleCountdown !== null ? 'Cancel timer capture' : 'Take photo'
      }
      accessibilityState={{
        disabled: !cameraReady || capturing,
        busy: capturing,
      }}
      onPress={handleShutterPress}
      disabled={!cameraReady || capturing}
      style={({ pressed }) => [
        styles.shutterOuter,
        isSideLayout && styles.shutterOuterRail,
        (!cameraReady || capturing) && styles.controlDisabled,
        pressed && cameraReady && !capturing && styles.shutterOuterPressed,
      ]}
    >
      <View
        style={[
          styles.shutterInner,
          visibleCountdown !== null && styles.shutterInnerCounting,
        ]}
      >
        {capturing ? (
          <ActivityIndicator color={colors.filmText} size="small" />
        ) : visibleCountdown !== null ? (
          <Text style={styles.shutterCountdownText}>{visibleCountdown}</Text>
        ) : null}
      </View>
    </Pressable>
  );

  const flashButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        canToggleFlash ? getFlashLabel(effectiveFlash) : 'Flash unavailable'
      }
      accessibilityState={{ disabled: !canToggleFlash || capturing }}
      onPress={handleCycleFlash}
      disabled={!canToggleFlash || capturing}
      style={({ pressed }) => [
        styles.toolButton,
        isSideLayout && styles.toolButtonRail,
        effectiveFlash !== 'off' && styles.toolButtonActive,
        pressed && canToggleFlash && styles.toolButtonPressed,
        (!canToggleFlash || capturing) && styles.controlDisabled,
      ]}
    >
      <Text
        style={[
          styles.toolButtonLabel,
          effectiveFlash !== 'off' && styles.toolButtonLabelActive,
        ]}
      >
        {canToggleFlash ? getFlashShortLabel(effectiveFlash) : 'N/A'}
      </Text>
      <Text style={styles.toolButtonSub}>
        {facing === 'front' ? 'SCREEN' : 'FLASH'}
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeDark} edges={['top', 'right', 'left']}>
      {!isSideLayout ? (
        <FilmStrip
          compact
          code={`SV-400 · ${aspectRatio} · ${activeFilter.shortLabel}`}
        />
      ) : null}

      <View
        style={[
          styles.cameraHeader,
          isSideLayout && styles.cameraHeaderCompact,
          { paddingHorizontal: gutter },
        ]}
      >
        <View style={[styles.headerInner, { maxWidth: contentMaxWidth }]}>
          <Button label="Back" variant="secondary" size="sm" onPress={handleBack} />

          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                settingsOpen ? 'Hide camera settings' : 'Show camera settings'
              }
              accessibilityState={{ expanded: settingsOpen }}
              onPress={() => setSettingsOpen((open) => !open)}
              style={({ pressed }) => [
                styles.headerChip,
                (settingsOpen || activeSettingsCount > 0) &&
                  styles.headerChipActive,
                pressed && styles.toolButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.headerChipText,
                  (settingsOpen || activeSettingsCount > 0) &&
                    styles.headerChipTextActive,
                ]}
              >
                {activeSettingsCount > 0
                  ? `CTRL ${activeSettingsCount}`
                  : 'CTRL'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle aspect ratio"
              onPress={handleCycleRatio}
              style={({ pressed }) => [
                styles.headerChip,
                aspectRatio !== '4:3' && styles.headerChipActive,
                pressed && styles.toolButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.headerChipText,
                  aspectRatio !== '4:3' && styles.headerChipTextActive,
                ]}
              >
                {aspectRatio}
              </Text>
            </Pressable>

            {shots.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  rollOpen ? 'Hide session roll' : 'Show session roll'
                }
                accessibilityState={{ expanded: rollOpen }}
                onPress={() => setRollOpen((open) => !open)}
                style={({ pressed }) => [
                  styles.headerChip,
                  rollOpen && styles.headerChipActive,
                  pressed && styles.toolButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.headerChipText,
                    rollOpen && styles.headerChipTextActive,
                  ]}
                >
                  ROLL {shots.length}
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.cameraStatus}>
              <View
                style={[
                  styles.liveDot,
                  cameraReady ? styles.liveDotReady : styles.liveDotWarming,
                ]}
              />
              <Text style={styles.cameraStatusText}>
                {cameraReady ? formatFrameCode(nextFrameNumber) : 'WARM'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.mainStage,
          isSideLayout && styles.mainStageRow,
        ]}
      >
        <View style={styles.viewfinderWrap} onLayout={handleViewfinderLayout}>
          <View style={[styles.cameraLayer, getWebFilterWrapperStyle(filterId)]}>
            <CameraView
              key={cameraKey}
              ref={cameraRef}
              style={styles.camera}
              facing={facing}
              flash={cameraFlashProp}
              enableTorch={effectiveTorch}
              zoom={zoom}
              ratio={Platform.OS === 'android' ? aspectRatio : undefined}
              autofocus={
                Platform.OS === 'ios' ? (afLocked ? 'on' : 'off') : undefined
              }
              selectedLens={
                Platform.OS === 'ios' &&
                facing === 'back' &&
                usingUltraWide &&
                ultraWideLensId
                  ? ultraWideLensId
                  : undefined
              }
              mode="picture"
              active={isFocused}
              mirror={facing === 'front' ? mirrorFront : false}
              animateShutter
              onCameraReady={() => setCameraReady(true)}
              onMountError={(event) => {
                setCameraReady(false);
                setMountError(
                  event.message || 'Unable to start the camera on this device.',
                );
              }}
            />
          </View>

          {/* Dark matte framing mask for 4:3 / 16:9 / 1:1 */}
          {maskInsets.top > 0 ? (
            <View
              pointerEvents="none"
              style={[styles.matteTop, { height: maskInsets.top }]}
            />
          ) : null}
          {maskInsets.bottom > 0 ? (
            <View
              pointerEvents="none"
              style={[styles.matteBottom, { height: maskInsets.bottom }]}
            />
          ) : null}
          {maskInsets.left > 0 ? (
            <View
              pointerEvents="none"
              style={[styles.matteLeft, { width: maskInsets.left }]}
            />
          ) : null}
          {maskInsets.right > 0 ? (
            <View
              pointerEvents="none"
              style={[styles.matteRight, { width: maskInsets.right }]}
            />
          ) : null}

          {/* Active framed viewfinder region (grid and corners) */}
          <View
            pointerEvents="none"
            style={[
              styles.activeFrame,
              {
                top: maskInsets.top,
                bottom: maskInsets.bottom,
                left: maskInsets.left,
                right: maskInsets.right,
              },
            ]}
          >
            <CameraGridOverlay mode={gridMode} />
            <ViewfinderCorners />
          </View>

          {/* Floating quick-settings bar overlays viewfinder so height never collapses */}
          {settingsOpen ? (
            <View style={styles.floatingSettings}>
              <CameraQuickSettings
                facing={facing}
                gridMode={gridMode}
                aspectRatio={aspectRatio}
                timerSeconds={timerSeconds}
                torchEnabled={effectiveTorch}
                mirrorFront={mirrorFront}
                shutterSound={shutterSound}
                afLocked={afLocked}
                onCycleGrid={handleCycleGrid}
                onCycleRatio={handleCycleRatio}
                onCycleTimer={handleCycleTimer}
                onToggleTorch={() => setTorchEnabled((value) => !value)}
                onToggleMirror={() => setMirrorFront((value) => !value)}
                onToggleShutterSound={() => setShutterSound((value) => !value)}
                onToggleAfLock={() => setAfLocked((value) => !value)}
              />
            </View>
          ) : null}

          {visibleCountdown !== null ? (
            <View pointerEvents="box-none" style={styles.countdownOverlay}>
              <View style={styles.countdownRing}>
                <Text style={styles.countdownNumber}>{visibleCountdown}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel self-timer"
                onPress={clearTimer}
                style={styles.cancelTimerButton}
              >
                <Text style={styles.cancelTimerText}>CANCEL TIMER</Text>
              </Pressable>
            </View>
          ) : null}

          {visibleScreenFlash ? (
            <View pointerEvents="none" style={styles.screenFlashPulse} />
          ) : null}

          {!cameraReady ? (
            <View pointerEvents="none" style={styles.warmingOverlay}>
              <ActivityIndicator color={colors.filmText} size="small" />
              <Text style={styles.warmingText}>INITIALIZING OPTICS…</Text>
            </View>
          ) : null}

          {cameraReady &&
          !settingsOpen &&
          (timerSeconds > 0 ||
            effectiveTorch ||
            (Platform.OS !== 'web' && filterId !== 'original')) ? (
            <View pointerEvents="none" style={styles.hudBadges}>
              {timerSeconds > 0 ? (
                <View style={styles.hudBadge}>
                  <Text style={styles.hudBadgeText}>
                    TIMER {getTimerShortLabel(timerSeconds)}
                  </Text>
                </View>
              ) : null}
              {effectiveTorch ? (
                <View style={styles.hudBadge}>
                  <Text style={styles.hudBadgeText}>TORCH ON</Text>
                </View>
              ) : null}
              {Platform.OS !== 'web' && filterId !== 'original' ? (
                <View style={styles.hudBadge}>
                  <Text style={styles.hudBadgeText}>
                    {activeFilter.shortLabel} · ON REVIEW
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {captureError ? (
            <View style={styles.captureErrorBanner}>
              <Text style={styles.captureErrorText}>{captureError}</Text>
            </View>
          ) : null}

          {cameraReady ? (
            <View
              style={[
                styles.zoomOverlay,
                captureError ? styles.zoomOverlayRaised : null,
              ]}
            >
              <CameraZoomBar
                zoom={zoom}
                hasUltraWide={facing === 'back' && Boolean(ultraWideLensId)}
                usingUltraWide={usingUltraWide}
                compact={isSideLayout}
                disabled={capturing || visibleCountdown !== null}
                onChangeZoom={handleChangeZoom}
              />
            </View>
          ) : null}
        </View>

        {isSideLayout ? (
          <View
            style={[
              styles.sideRail,
              {
                paddingRight: insets.right + spacing.sm,
                paddingBottom: insets.bottom + spacing.xs,
              },
            ]}
          >
            {flashButton}
            {shutterButton}
            {flipButton}
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.controlsDock,
          isSideLayout && styles.controlsDockCompact,
          {
            paddingHorizontal: gutter,
            paddingBottom: insets.bottom + (isSideLayout ? spacing.xs + 2 : spacing.md),
          },
        ]}
      >
        <View style={[styles.filterDockWrap, { maxWidth: contentMaxWidth }]}>
          <CameraFilterStrip
            selected={filterId}
            variant="dark"
            onSelect={setFilterId}
          />
        </View>

        {shots.length > 0 && rollOpen ? (
          <View style={[styles.rollStripWrap, { maxWidth: contentMaxWidth }]}>
            {!isSideLayout ? (
              <Text style={styles.rollLabel}>
                SESSION ROLL ({shots.length}) · KEPT IN MEMORY
              </Text>
            ) : null}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rollRow}
            >
              {shots.map((shot) => {
                const shotFilter = shot.filterId ?? 'original';
                return (
                  <Pressable
                    key={shot.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Inspect frame ${shot.frameCode}`}
                    onPress={() => setSelectedShot(shot)}
                    style={[
                      styles.thumbFrame,
                      isSideLayout && styles.thumbFrameCompact,
                    ]}
                  >
                    <View
                      style={[
                        styles.thumbImageWrap,
                        getWebFilterWrapperStyle(shotFilter),
                      ]}
                    >
                      <Image
                        source={{ uri: shot.uri }}
                        style={[
                          styles.thumbImage,
                          getNativeImageFilterStyle(shotFilter),
                        ]}
                        resizeMode="cover"
                      />
                    </View>
                    {!isSideLayout ? (
                      <Text style={styles.thumbCode}>{shot.frameCode}</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {!isSideLayout ? (
          <View style={[styles.controlsRow, { maxWidth: contentMaxWidth }]}>
            {flipButton}
            {shutterButton}
            {flashButton}
          </View>
        ) : null}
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
    paddingVertical: spacing.sm,
  },
  cameraHeaderCompact: {
    paddingVertical: spacing.xs,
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
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    flexShrink: 1,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  headerChip: {
    backgroundColor: colors.filmSurface,
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
  },
  headerChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  headerChipText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  headerChipTextActive: {
    color: colors.primaryText,
  },
  cameraStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.filmSurface,
    borderWidth: borderWidths.hairline,
    borderColor: colors.filmEdge,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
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
  mainStage: {
    flex: 1,
    flexDirection: 'column',
    minHeight: 0,
  },
  mainStageRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  viewfinderWrap: {
    flex: 1,
    minHeight: 160,
    position: 'relative',
    backgroundColor: '#0D0C0A',
    overflow: 'hidden',
  },
  cameraLayer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  floatingSettings: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
  },
  matteTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(13, 12, 10, 0.86)',
  },
  matteBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(13, 12, 10, 0.86)',
  },
  matteLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(13, 12, 10, 0.86)',
  },
  matteRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(13, 12, 10, 0.86)',
  },
  activeFrame: {
    position: 'absolute',
    overflow: 'hidden',
  },
  cornersLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    margin: spacing.md,
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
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
  hudBadges: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  hudBadge: {
    backgroundColor: 'rgba(27, 25, 22, 0.84)',
    borderWidth: borderWidths.hairline,
    borderColor: colors.primary,
    borderRadius: radii.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  hudBadgeText: {
    color: colors.amberSoft,
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  zoomOverlay: {
    position: 'absolute',
    bottom: spacing.sm,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  zoomOverlayRaised: {
    bottom: 52,
  },
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(13, 12, 10, 0.25)',
  },
  countdownRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: colors.primary,
    backgroundColor: 'rgba(27, 25, 22, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 48,
    fontWeight: '700',
  },
  cancelTimerButton: {
    backgroundColor: colors.film,
    borderWidth: borderWidths.ink,
    borderColor: colors.filmText,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  cancelTimerText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontWeight: '700',
    ...typeScale.micro,
  },
  screenFlashPulse: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 252, 245, 0.94)',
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
    bottom: spacing.sm,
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
  sideRail: {
    width: 96,
    backgroundColor: colors.film,
    borderLeftWidth: borderWidths.hairline,
    borderLeftColor: colors.filmEdge,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingLeft: spacing.xs,
    paddingTop: spacing.xs,
    gap: spacing.xs,
  },
  controlsDock: {
    backgroundColor: colors.film,
    borderTopWidth: borderWidths.heavy,
    borderTopColor: colors.filmEdge,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  controlsDockCompact: {
    borderTopWidth: borderWidths.hairline,
    paddingTop: spacing.xs + 1,
    gap: spacing.xs,
  },
  filterDockWrap: {
    width: '100%',
    alignSelf: 'center',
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
  thumbFrameCompact: {
    width: 40,
    padding: 2,
  },
  thumbImageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.filmSurface,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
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
  toolButtonRail: {
    minWidth: 72,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
  },
  toolButtonActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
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
  toolButtonLabelActive: {
    color: colors.primaryText,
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
  shutterOuterRail: {
    width: 60,
    height: 60,
    borderRadius: 30,
    padding: 4,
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
  shutterInnerCounting: {
    backgroundColor: colors.amber,
  },
  shutterCountdownText: {
    color: colors.filmText,
    fontFamily: fonts.mono,
    fontSize: 22,
    fontWeight: '700',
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
    alignSelf: 'center',
    backgroundColor: colors.film,
    borderWidth: borderWidths.ink,
    borderColor: colors.ink,
    overflow: 'hidden',
  },
  previewFilterLayer: {
    width: '100%',
    height: '100%',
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
  metaChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  metaChip: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: borderWidths.hairline,
    borderColor: colors.ruleDark,
    borderRadius: radii.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  metaChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  metaChipText: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  metaChipTextActive: {
    color: colors.primaryText,
  },
  previewFilterWrap: {
    width: '100%',
    maxWidth: 520,
    gap: spacing.xs,
  },
  previewFilterLabel: {
    color: colors.textMuted,
    fontFamily: fonts.mono,
    fontWeight: '700',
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
