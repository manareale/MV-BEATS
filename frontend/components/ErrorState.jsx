
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';

export default function ErrorState({

    icon = 'alert-circle-outline',

    title = 'Une erreur est survenue',

    message = 'Impossible de terminer cette opération.',

    buttonText = 'Réessayer',

    onRetry = null,

    isRetrying = false,

    fullScreen = false,

}) {

    // Récupération du thème actif
    const { colors } = useTheme();

    const styles = createStyles(colors);

    return (

        <View
            style={[
                styles.container,

                fullScreen &&
                    styles.fullScreenContainer,
            ]}
        >

            {/* Icône d'erreur */}
            <View style={styles.iconContainer}>

                <Ionicons
                    name={icon}
                    size={42}
                    color={colors.error}
                    accessible={false}
                />

            </View>

            {/* Titre de l'erreur */}
            <Text
                style={styles.title}
                accessibilityRole="header"
            >

                {title}

            </Text>

            {/* Message explicatif */}
            <Text
                style={styles.message}
                accessibilityLiveRegion="polite"
            >

                {message}

            </Text>

            {/* Bouton facultatif pour réessayer */}
            {typeof onRetry === 'function' && (

                <Pressable
                    style={({ pressed }) => [

                        styles.retryButton,

                        {
                            opacity:
                                pressed || isRetrying
                                    ? 0.6
                                    : 1,
                        },

                    ]}
                    onPress={onRetry}
                    disabled={isRetrying}
                    accessibilityRole="button"
                    accessibilityLabel={
                        isRetrying
                            ? 'Nouvelle tentative en cours'
                            : buttonText
                    }
                    accessibilityState={{
                        disabled: isRetrying,
                        busy: isRetrying,
                    }}
                >

                    {isRetrying ? (

                        <ActivityIndicator
                            size="small"
                            color={colors.background}
                        />

                    ) : (

                        <Ionicons
                            name="refresh-outline"
                            size={20}
                            color={colors.background}
                        />

                    )}

                    <Text style={styles.buttonText}>

                        {isRetrying
                            ? 'Chargement...'
                            : buttonText}

                    </Text>

                </Pressable>

            )}

        </View>

    );

}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>

    StyleSheet.create({

        container: {
            backgroundColor: colors.surface,
            borderRadius: 14,
            paddingVertical: 30,
            paddingHorizontal: 20,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            width: '100%',
        },

        // Affichage sur une page entière
        fullScreenContainer: {
            flex: 1,
            backgroundColor: colors.background,
            borderRadius: 0,
        },

        // Conteneur de l'icône
        iconContainer: {
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.error,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 5,
        },

        // Titre
        title: {
            color: colors.text,
            fontSize: 20,
            fontWeight: 'bold',
            textAlign: 'center',
        },

        // Message
        message: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 21,
            textAlign: 'center',
            maxWidth: 300,
        },

        // Bouton Réessayer
        retryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingHorizontal: 24,
            paddingVertical: 13,
            marginTop: 8,
            minHeight: 44,
            gap: 8,
        },

        buttonText: {
            color: colors.background,
            fontSize: 14,
            fontWeight: 'bold',
            textAlign: 'center',
        },

    });
