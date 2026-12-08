
import {
    View,
    Text,
    Pressable,
    StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';

export default function EmptyState({

    icon = 'musical-notes-outline',

    title = 'Aucun contenu',

    message = 'Aucun élément disponible pour le moment.',

    buttonText = null,

    onPress = null,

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

            {/* Icône */}
            <View style={styles.iconContainer}>

                <Ionicons
                    name={icon}
                    size={38}
                    color={colors.primary}
                    accessible={false}
                />

            </View>

            {/* Titre */}
            <Text
                style={styles.title}
                accessibilityRole="header"
            >

                {title}

            </Text>

            {/* Message */}
            <Text style={styles.message}>

                {message}

            </Text>

            {/* Bouton facultatif */}
            {buttonText &&
                typeof onPress === 'function' && (

                <Pressable
                    style={({ pressed }) => [

                        styles.button,

                        {
                            opacity: pressed ? 0.7 : 1,
                        },

                    ]}
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel={buttonText}
                >

                    <Text style={styles.buttonText}>

                        {buttonText}

                    </Text>

                </Pressable>

            )}

        </View>

    );

}

// Styles dynamiques selon le thème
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
            width: 75,
            height: 75,
            borderRadius: 37.5,
            backgroundColor: colors.card,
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

        // Bouton
        button: {
            backgroundColor: colors.primary,
            paddingVertical: 13,
            paddingHorizontal: 24,
            borderRadius: 25,
            marginTop: 8,
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        buttonText: {
            color: colors.background,
            fontSize: 14,
            fontWeight: 'bold',
            textAlign: 'center',
        },

    });
