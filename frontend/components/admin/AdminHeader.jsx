import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../../contexts/ThemeContext';

export default function AdminHeader({
    title = 'Administration',
    onBack,
}) {
    const router = useRouter();
    const { colors } = useTheme();

    const primary = colors.primary ?? '#1DB954';

    const handleBack = () => {
        if (onBack) {
            onBack();
            return;
        }

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }
    };

    return (
        <View
            style={[
                styles.container,
                { borderBottomColor: colors.border },
            ]}
        >
            <TouchableOpacity
                style={[
                    styles.backButton,
                    { backgroundColor: colors.surface },
                ]}
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Retour"
            >
                <Ionicons
                    name="arrow-back"
                    size={23}
                    color={colors.text}
                />
            </TouchableOpacity>

            <Text
                style={[
                    styles.title,
                    { color: colors.text },
                ]}
                numberOfLines={1}
            >
                {title}
            </Text>

            <View style={styles.iconContainer}>
                <Ionicons
                    name="shield-checkmark"
                    size={25}
                    color={primary}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },

    backButton: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        flex: 1,
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
        marginHorizontal: 12,
    },

    iconContainer: {
        width: 42,
        alignItems: 'center',
        justifyContent: 'center',
    },
});