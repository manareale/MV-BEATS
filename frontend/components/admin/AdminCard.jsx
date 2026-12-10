import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../contexts/ThemeContext';

export default function AdminCard({
    title,
    description,
    icon,
    accentColor = '#1DB954',
    onPress,
    disabled = false,
}) {
    const { colors } = useTheme();

    return (
        <TouchableOpacity
            style={[
                styles.card,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: disabled ? 0.55 : 1,
                },
            ]}
            activeOpacity={0.75}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={{ disabled }}
        >
            <View
                style={[
                    styles.iconContainer,
                    {
                        backgroundColor: `${accentColor}20`,
                    },
                ]}
            >
                <Ionicons
                    name={icon}
                    size={26}
                    color={accentColor}
                />
            </View>

            <Text
                style={[
                    styles.title,
                    { color: colors.text },
                ]}
            >
                {title}
            </Text>

            <Text
                style={[
                    styles.description,
                    {
                        color:
                            colors.textSecondary ??
                            colors.text,
                    },
                ]}
            >
                {description}
            </Text>

            <View style={styles.footer}>
                <Ionicons
                    name={
                        disabled
                            ? 'lock-closed-outline'
                            : 'arrow-forward'
                    }
                    size={20}
                    color={accentColor}
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        minHeight: 165,
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
    },

    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },

    title: {
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 5,
    },

    description: {
        fontSize: 12,
        lineHeight: 18,
    },

    footer: {
        alignItems: 'flex-end',
        marginTop: 'auto',
        paddingTop: 12,
    },
});