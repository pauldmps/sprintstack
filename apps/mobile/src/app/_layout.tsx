import '../global.css';
import '@/lib/monitoring';
import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/archivo';
import { PortalHost } from '@rn-primitives/portal';
import { ApiProvider } from '@sprintstack/api-client/provider';
import { DEFAULT_LOCALE, MESSAGES } from '@sprintstack/shared/i18n';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView as BaseGestureHandlerRootView } from 'react-native-gesture-handler';
import { useUniwind, withUniwind } from 'uniwind';
import { IntlProvider } from 'use-intl';
import { apiOptions } from '@/lib/api-client';

const GestureHandlerRootView = withUniwind(BaseGestureHandlerRootView);

// Dates and relative times format in the device's zone.
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Keep the native splash (app.json) up until the fonts are in, so there's no blank frame.
SplashScreen.preventAutoHideAsync();

const RootLayout = () => {
  const { theme } = useUniwind();
  // The families @ui/text's Text picks per weight.
  const [fontsLoaded, fontError] = useFonts({
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
  });
  // A font that fails to load falls back to the system font rather than holding the splash.
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView className="flex-1">
      {/* English only for now, matching the web app (apps/web/src/i18n/request.ts). */}
      <IntlProvider locale={DEFAULT_LOCALE} messages={MESSAGES[DEFAULT_LOCALE]} timeZone={timeZone}>
        <ApiProvider {...apiOptions}>
          {/* iOS takes the status bar style from the screens, not from <StatusBar>. */}
          <Stack
            screenOptions={{
              headerShown: false,
              statusBarStyle: theme === 'dark' ? 'light' : 'dark',
            }}
          />
          {/* Where @ui/dialog renders, above every screen and inside the providers. */}
          <PortalHost />
        </ApiProvider>
      </IntlProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
