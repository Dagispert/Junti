import { Caveat_600SemiBold, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { Fraunces_400Regular_Italic, Fraunces_500Medium } from '@expo-google-fonts/fraunces';
import {
  DarkTheme,
  DefaultTheme,
  router,
  Stack,
  ThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { AuthScreen, ProfileSetup } from '@/components/auth-screen';
import { ColaEnvio } from '@/components/cola-envio';
import { GuiaInstalar } from '@/components/guia-instalar';
import { IntroCinematic } from '@/components/cinematics';
import { useTheme } from '@/constants/theme';
import { aplicarEnLaWeb, useEsquema } from '@/lib/appearance';
import { StoreProvider, useStore } from '@/data/store';
import { AlDia } from '@/lib/al-dia';
import { apuntarError, instalarErrores } from '@/lib/errores';
import { arrancar as arrancarInclinacion } from '@/lib/inclinacion';
import { prepararSonidos } from '@/lib/sonidos';
import { mostrarGuia } from '@/lib/instalar';
import { rememberInvite, takeInvite } from '@/lib/invite';
import { setupInstallable } from '@/lib/push';
import { markIntroDone } from '@/lib/tour';

/**
 * Si una pantalla se rompe del todo: se apunta el error y, en vez de una
 * pantalla en blanco, se ofrece volver a intentarlo.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => apuntarError(error, 'pantalla'), [error]);
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: 32,
        backgroundColor: theme.background,
      }}>
      <Text style={{ color: theme.text, fontSize: 22, fontWeight: '600', textAlign: 'center' }}>
        Algo se ha torcido
      </Text>
      <Text style={{ color: theme.textSecondary, fontSize: 16, textAlign: 'center' }}>
        Ya nos ha llegado el aviso para arreglarlo. Prueba otra vez.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={{
          backgroundColor: theme.accent,
          paddingHorizontal: 24,
          paddingVertical: 12,
          borderRadius: 999,
        }}>
        <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: '600' }}>
          Volver a intentarlo
        </Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  // claro, oscuro o como el móvil (se elige en Ajustes)
  const esquema = useEsquema();
  const dark = esquema === 'dark';
  // y el tema de colores de cada persona
  const tema = useTheme();
  useEffect(() => aplicarEnLaWeb(esquema, tema.background), [esquema, tema.background]);
  const base = dark ? DarkTheme : DefaultTheme;
  const navTema = {
    ...base,
    colors: {
      ...base.colors,
      background: tema.background,
      card: tema.card,
      text: tema.text,
      border: tema.border,
      primary: tema.accent,
    },
  };
  useFonts({ Caveat_600SemiBold, Caveat_700Bold, Fraunces_400Regular_Italic, Fraunces_500Medium });
  useEffect(setupInstallable, []);
  useEffect(rememberInvite, []);
  useEffect(instalarErrores, []);
  // la inclinación del móvil (en el iPhone, el permiso se pide con el primer toque)
  useEffect(arrancarInclinacion, []);
  // los efectos de sonido (se desbloquean con el primer toque)
  useEffect(prepararSonidos, []);
  return (
    <ThemeProvider value={navTema}>
      <StoreProvider>
        <Gate />
        <AlDia />
        <ColaEnvio />
        <StatusBar style={dark ? 'light' : 'dark'} />
      </StoreProvider>
    </ThemeProvider>
  );
}

// La app ya trae su propio modo oscuro: se le dice al navegador cuál usa
// (ver aplicarEnLaWeb) para que no «oscurezca» la página por su cuenta
// (Samsung Internet y otros Android dejaban letras invisibles sobre el fondo).

/** Sin sesión no se llega a ninguna pantalla de la app. */
function Gate() {
  const { status } = useStore();
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => {
    setIntro(false);
    markIntroDone();
  }, []);
  const theme = useTheme();
  // PROVISIONAL (hasta la app de verdad): desde el navegador del móvil, lo
  // primero es la guía para instalarla.
  const [guia, setGuia] = useState(mostrarGuia);
  // Una invitación que llegó por enlace antes de entrar: se abre al estar dentro.
  useEffect(() => {
    if (status !== 'ready') return;
    const code = takeInvite();
    if (code && !window.location.pathname.endsWith('/join')) {
      router.push({ pathname: '/join', params: { code } });
    }
  }, [status]);
  if (guia) return <GuiaInstalar onSeguir={() => setGuia(false)} />;
  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator color={theme.textSecondary} />
      </View>
    );
  }
  if (status === 'signedOut') return <AuthScreen />;
  if (status === 'needsProfile') return <ProfileSetup />;
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="publish" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-group" options={{ presentation: 'modal' }} />
        <Stack.Screen name="join" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="personaje" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="group-settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-song" options={{ presentation: 'modal' }} />
        <Stack.Screen name="event" options={{ presentation: 'modal' }} />
        <Stack.Screen name="legal" options={{ presentation: 'modal' }} />
        <Stack.Screen name="errores" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-challenge" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ask" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-karaoke" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-cuento" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-zoom" options={{ presentation: 'modal' }} />
        <Stack.Screen name="zoom/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-dibujo" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dibujo/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="cuento/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="notificaciones" options={{ presentation: 'modal' }} />
        <Stack.Screen
          name="karaoke/[id]"
          options={{ presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen name="new-album" options={{ presentation: 'modal' }} />
        <Stack.Screen
          name="recap"
          options={{ presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen
          name="historia"
          options={{ presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen name="moment/[id]" options={{ presentation: 'modal' }} />
      </Stack>
      {intro && <IntroCinematic onDone={endIntro} />}
    </View>
  );
}
