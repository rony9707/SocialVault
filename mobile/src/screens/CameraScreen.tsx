import { useAuth } from '@clerk/expo';
import { Redirect, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CameraCaptureView } from '../components/camera/CameraCaptureView';
import { StateView } from '../components/ui/StateView';
import { colors } from '../constants/theme';
import { getCameraAccessState } from '../utils/cameraAccess';

export function CameraScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const accessState = getCameraAccessState({ isLoaded, isSignedIn });

  if (accessState === 'loading') {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.background }}
        edges={['top', 'right', 'bottom', 'left']}
      >
        <StateView loading message="Checking your session…" />
      </SafeAreaView>
    );
  }

  // Strictly block camera mounting and permission requests when signed out.
  if (accessState === 'unauthorized') {
    return <Redirect href="/" />;
  }

  // Close always goes to the profile page. The camera is the entry screen when
  // signed in, so going back to "/" would redirect straight back to the camera.
  const handleClose = () => {
    router.replace('/profile');
  };

  return <CameraCaptureView onClose={handleClose} />;
}
