import { Keyboard as KeyboardIcon, Send, Smile } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useNow } from '@/shared/hooks/useNow';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '@/shared/ui';
import { useLiveRoomStore } from '../store/liveRoomStore';

const EMOJIS = [
  '😂',
  '🤣',
  '😍',
  '🥰',
  '😎',
  '🤑',
  '😱',
  '😭',
  '😡',
  '🙏',
  '👏',
  '🙌',
  '💪',
  '👍',
  '👌',
  '🤞',
  '🔥',
  '💯',
  '🎉',
  '🎲',
  '🍀',
  '💰',
  '💸',
  '🏆',
  '👑',
  '❤️',
  '💔',
  '😏',
  '🤔',
  '😴',
  '🤡',
  '⚡',
  '🔴',
  '🟢',
  '🟡',
  '🟠',
  '🟣',
  '🔵',
  '✅',
  '❌',
];

/**
 * Barra de comentario estilo TikTok: al escribir se agranda con emojis y botón de enviar;
 * mientras no se escribe muestra las acciones (`actions`: mochila, me gusta, compartir).
 * `onTypingChange` avisa si el jugador está escribiendo (teclado o emojis abiertos): la sala
 * sube la barra sobre el teclado y oculta el tablero mientras tanto.
 */
export function CommentBar({
  actions,
  onTypingChange,
}: {
  actions: ReactNode;
  onTypingChange?: (typing: boolean) => void;
}) {
  const theme = useTheme();
  const sendChat = useLiveRoomStore(s => s.sendChat);
  const myMutedUntil = useLiveRoomStore(s => s.myMutedUntil);
  const now = useNow(myMutedUntil ? 1000 : null);
  const muted = Boolean(myMutedUntil && new Date(myMutedUntil).getTime() > now);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const input = useRef<TextInputInstance>(null);
  const composing = focused || emojiOpen || text.length > 0;
  const typing = focused || emojiOpen;

  useEffect(() => {
    onTypingChange?.(typing);
  }, [typing, onTypingChange]);

  // Android: el botón "atrás" cierra el teclado pero deja el campo enfocado; se suelta aquí
  // para que vuelva el tablero (al pasar a emojis el panel sigue abierto: `emojiOpen`).
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () =>
      input.current?.blur(),
    );
    return () => sub.remove();
  }, []);

  const submit = async () => {
    const value = text.trim();
    if (!value || muted) return;
    setEmojiOpen(false);
    Keyboard.dismiss();
    if (await sendChat(value)) setText('');
  };

  return (
    <View>
      {emojiOpen ? (
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(150)}
          style={[styles.emojis, { backgroundColor: theme.surface }]}
        >
          {EMOJIS.map(e => (
            <Pressable
              key={e}
              onPress={() => setText(c => (c + e).slice(0, 200))}
              style={styles.emoji}
              accessibilityLabel={`Agregar ${e}`}
            >
              <AppText style={{ fontSize: 24 }}>{e}</AppText>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
      <View style={styles.row}>
        <View
          style={[
            styles.box,
            composing ? { backgroundColor: '#fff' } : styles.boxIdle,
          ]}
        >
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            editable={!muted}
            placeholder={muted ? 'Estás silenciado…' : 'Comentar…'}
            placeholderTextColor={
              composing ? '#94a3b8' : 'rgba(255,255,255,0.55)'
            }
            style={[styles.input, { color: composing ? theme.night : '#fff' }]}
            maxLength={200}
            returnKeyType="send"
            onSubmitEditing={() => void submit()}
            onFocus={() => {
              setFocused(true);
              setEmojiOpen(false);
            }}
            onBlur={() => setFocused(false)}
            accessibilityLabel="Comentar en el chat"
          />
          {composing ? (
            <>
              <Pressable
                onPress={() => {
                  if (emojiOpen) {
                    setEmojiOpen(false);
                    input.current?.focus();
                  } else {
                    Keyboard.dismiss();
                    setEmojiOpen(true);
                  }
                }}
                style={styles.inline}
                accessibilityLabel={emojiOpen ? 'Volver al teclado' : 'Emojis'}
              >
                <Icon
                  icon={emojiOpen ? KeyboardIcon : Smile}
                  size={20}
                  color="#475569"
                />
              </Pressable>
              <Pressable
                onPress={() => void submit()}
                disabled={!text.trim() || muted}
                style={[
                  styles.send,
                  { opacity: !text.trim() || muted ? 0.4 : 1 },
                ]}
                accessibilityLabel="Enviar comentario"
              >
                <Icon icon={Send} size={15} color="#fff" />
              </Pressable>
            </>
          ) : null}
        </View>
        {!composing ? actions : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.sm + 2,
    paddingTop: 6,
  },
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingLeft: space.md + 2,
    paddingRight: space.xs,
    minHeight: 42,
  },
  boxIdle: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  input: { flex: 1, fontSize: 14, paddingVertical: space.sm },
  inline: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  send: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fe2c55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojis: {
    marginHorizontal: space.sm,
    marginBottom: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    padding: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emoji: {
    width: '12.5%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
