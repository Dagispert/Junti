import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreadorPersonaje } from '@/components/creador-personaje';
import { useTheme } from '@/constants/theme';
import { errorText, useStore } from '@/data/store';
import { sonar } from '@/lib/sonidos';
import { rutaPieza } from '@/personaje/ruta';
import { provisional } from '@/personaje/tipos';

/** Crear o cambiar tu personaje: el que sale en las historias. */
export default function MiPersonaje() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { me, user, savePersonaje } = useStore();
  const mio = user(me).personaje;
  // (solo al abrir: mientras se cambia, manda el creador)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const inicial = useMemo(() => mio ?? provisional(me), []);
  const [fallo, setFallo] = useState('');
  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}>
      {!!fallo && (
        <Text
          accessibilityRole="alert"
          style={{ color: theme.text, padding: 14, textAlign: 'center', fontSize: 15 }}>
          {fallo}
        </Text>
      )}
      <View style={{ flex: 1 }}>
        <CreadorPersonaje
          inicial={inicial}
          tema={theme}
          ruta={rutaPieza}
          sonido={sonar}
          onGuardar={async (p) => {
            setFallo('');
            try {
              await savePersonaje(p);
            } catch (e) {
              setFallo(errorText(e));
              throw e;
            }
          }}
          onCerrar={cerrar}
        />
      </View>
    </View>
  );
}
