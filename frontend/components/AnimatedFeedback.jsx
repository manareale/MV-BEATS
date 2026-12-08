
import {
    View,
    Text,
    Modal,
    Pressable,
    StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import Animated, {
    FadeIn,
    ZoomIn,
} from 'react-native-reanimated';

import { useTheme } from '../contexts/ThemeContext';

export default function AnimatedFeedback({
    visible,
    title = 'Succès !',
    message = '',
    buttonText = 'Terminer',
    onClose,
}) {

    const { colors } = useTheme();

    const styles = createStyles(colors);

    return (

        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >

            {visible && (

                <Animated.View
                    entering={FadeIn.duration(250)}
                    style={styles.overlay}
                >

                    <Animated.View
                        entering={ZoomIn.duration(400)}
                        style={styles.modal}
                        accessibilityViewIsModal
                    >

                        {/* Icône de confirmation */}
                        <Animated.View
                            entering={ZoomIn
                                .delay(150)
                                .springify()
                                .damping(12)}
                            style={styles.iconContainer}
                        >

                            <Ionicons
                                name="checkmark"
                                size={48}
                                color={colors.background}
                            />

                        </Animated.View>

                        {/* Titre */}
                        <Text style={styles.title}>
                            {title}
                        </Text>

                        {/* Message */}
                        <Text style={styles.message}>
                            {message}
                        </Text>

                        {/* Bouton de fermeture */}
                        <Pressable
                            style={({ pressed }) => [
                                styles.button,
                                {
                                    opacity: pressed
                                        ? 0.7
                                        : 1,
                                },
                            ]}
                            onPress={onClose}
                            accessibilityRole="button"
                        >

                            <Text style={styles.buttonText}>
                                {buttonText}
                            </Text>

                        </Pressable>

                    </Animated.View>

                </Animated.View>

            )}

        </Modal>

    );

}

const createStyles = (colors) => StyleSheet.create({

    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 25,
    },

    modal: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: colors.surface,
        borderRadius: 24,
        padding: 25,
        alignItems: 'center',
    },

    iconContainer: {
        width: 85,
        height: 85,
        borderRadius: 45,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },

    title: {
        color: colors.text,
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 12,
    },

    message: {
        color: colors.textSecondary,
        fontSize: 15,
        lineHeight: 23,
        textAlign: 'center',
        marginBottom: 25,
    },

    button: {
        width: '100%',
        backgroundColor: colors.primary,
        borderRadius: 30,
        paddingVertical: 15,
        alignItems: 'center',
    },

    buttonText: {
        color: colors.background,
        fontSize: 16,
        fontWeight: 'bold',
    },

});
