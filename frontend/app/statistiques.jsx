
import {
    View,
    Text,
    Pressable,
    ScrollView,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';

import SectionHeader from '../components/SectionHeader';

export default function StatisticsScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    const { profile } = useAuth();

    const {
        playlists,
        totalPlaylists,
        totalFavorites,
    } = useLibrary();

    const styles = createStyles(colors);

    // Nombre total de chansons dans les playlists
    const totalSongsInPlaylists = playlists.reduce(
        (total, playlist) =>
            total + playlist.songIds.length,
        0
    );

    // Nombre de chansons différentes
    const uniqueSongIds = new Set(
        playlists.flatMap(
            (playlist) => playlist.songIds
        )
    );

    const totalUniqueSongs = uniqueSongIds.size;

    // Moyenne de chansons par playlist
    const averageSongs =
        totalPlaylists > 0
            ? totalSongsInPlaylists / totalPlaylists
            : 0;

    // Trier les playlists selon leur nombre de chansons
    const sortedPlaylists = [...playlists].sort(
        (a, b) =>
            b.songIds.length - a.songIds.length
    );

    // Nombre maximal de chansons dans une playlist
    const maxSongs = Math.max(
        1,
        ...playlists.map(
            (playlist) => playlist.songIds.length
        )
    );

    // Cartes de statistiques
    const statistics = [
        {
            id: 'playlists',
            label: 'Playlists',
            value: totalPlaylists,
            icon: 'list-outline',
            route: '/playlists',
        },
        {
            id: 'favorites',
            label: 'Favoris',
            value: totalFavorites,
            icon: 'heart-outline',
            route: '/favoris',
        },
        {
            id: 'songs',
            label: 'Chansons dans les playlists',
            value: totalSongsInPlaylists,
            icon: 'musical-notes-outline',
            route: '/playlists',
        },
        {
            id: 'unique',
            label: 'Chansons différentes',
            value: totalUniqueSongs,
            icon: 'disc-outline',
            route: null,
        },
    ];

    // Retour à la page précédente
    const handleBack = () => {

        if (router.canGoBack()) {

            router.back();

        } else {

            router.replace('/profil');

        }

    };

    // Navigation vers une playlist
    const handlePlaylistPress = (playlist) => {

        router.push({

            pathname: '/playlist/[id]',

            params: {
                id: String(playlist.id),
            },

        });

    };

    // Navigation depuis une carte
    const handleStatPress = (stat) => {

        if (stat.route) {

            router.push(stat.route);

        }

    };

    return (

        <SafeAreaView style={styles.container}>

            {/* Barre de navigation */}
            <View style={styles.header}>

                <Pressable
                    style={styles.headerButton}
                    onPress={handleBack}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                >

                    <Ionicons
                        name="arrow-back"
                        size={26}
                        color={colors.text}
                    />

                </Pressable>

                <Text style={styles.headerTitle}>

                    Mes statistiques

                </Text>

                <View style={styles.headerButton} />

            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >

                {/* Présentation */}
                <Text style={styles.title}>

                    Votre univers musical

                </Text>

                <Text style={styles.subtitle}>

                    Découvrez les statistiques de votre bibliothèque,
                    {' '}{profile?.name || 'Utilisateur'}.

                </Text>

                {/* Cartes de statistiques */}
                <View style={styles.statsGrid}>

                    {statistics.map((stat) => (

                        <Pressable
                            key={stat.id}
                            style={({ pressed }) => [

                                styles.statCard,

                                {
                                    opacity:
                                        pressed && stat.route
                                            ? 0.7
                                            : 1,
                                },

                            ]}
                            onPress={() => handleStatPress(stat)}
                            disabled={!stat.route}
                            accessibilityRole={
                                stat.route ? 'button' : 'text'
                            }
                            accessibilityLabel={
                                `${stat.label} : ${stat.value}`
                            }
                        >

                            <View style={styles.statTopRow}>

                                <View style={styles.statIcon}>

                                    <Ionicons
                                        name={stat.icon}
                                        size={26}
                                        color={colors.primary}
                                    />

                                </View>

                                {stat.route && (

                                    <Ionicons
                                        name="chevron-forward"
                                        size={18}
                                        color={colors.textSecondary}
                                    />

                                )}

                            </View>

                            <Text style={styles.statValue}>

                                {stat.value}

                            </Text>

                            <Text style={styles.statLabel}>

                                {stat.label}

                            </Text>

                        </Pressable>

                    ))}

                </View>

                {/* Répartition des playlists */}
                <View style={styles.section}>

                    <SectionHeader
                        title="Répartition des playlists"
                    />

                    <Text style={styles.sectionDescription}>

                        Nombre de chansons dans chaque playlist.

                    </Text>

                    {sortedPlaylists.length > 0 ? (

                        <View style={styles.chartContainer}>

                            {sortedPlaylists.map((playlist) => {

                                const songCount =
                                    playlist.songIds.length;

                                const barWidth =
                                    (songCount / maxSongs) * 100;

                                return (

                                    <Pressable
                                        key={playlist.id}
                                        style={styles.chartItem}
                                        onPress={() =>
                                            handlePlaylistPress(playlist)
                                        }
                                        accessibilityRole="button"
                                        accessibilityLabel={
                                            `${playlist.name}, ${songCount} chansons`
                                        }
                                    >

                                        <View style={styles.chartItemHeader}>

                                            <View
                                                style={styles.playlistNameContainer}
                                            >

                                                <View
                                                    style={[
                                                        styles.colorIndicator,
                                                        {
                                                            backgroundColor:
                                                                playlist.color ||
                                                                colors.primary,
                                                        },
                                                    ]}
                                                />

                                                <Text
                                                    style={styles.playlistName}
                                                    numberOfLines={1}
                                                >

                                                    {playlist.name}

                                                </Text>

                                            </View>

                                            <Text style={styles.songCount}>

                                                {songCount}{' '}

                                                {songCount === 1
                                                    ? 'chanson'
                                                    : 'chansons'}

                                            </Text>

                                        </View>

                                        {/* Barre du graphique */}
                                        <View style={styles.barBackground}>

                                            <View
                                                style={[
                                                    styles.barFill,
                                                    {
                                                        width: `${barWidth}%`,

                                                        backgroundColor:
                                                            playlist.color ||
                                                            colors.primary,
                                                    },
                                                ]}
                                            />

                                        </View>

                                    </Pressable>

                                );

                            })}

                        </View>

                    ) : (

                        <View style={styles.emptyContainer}>

                            <Ionicons
                                name="stats-chart-outline"
                                size={60}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.emptyTitle}>

                                Aucune playlist

                            </Text>

                            <Text style={styles.emptyText}>

                                Créez une playlist pour afficher
                                vos statistiques.

                            </Text>

                            <Pressable
                                style={styles.primaryButton}
                                onPress={() =>
                                    router.push('/creer-playlist')
                                }
                                accessibilityRole="button"
                            >

                                <Text style={styles.primaryButtonText}>

                                    Créer une playlist

                                </Text>

                            </Pressable>

                        </View>

                    )}

                </View>

                {/* Résumé de la collection */}
                <View style={styles.section}>

                    <SectionHeader title="Votre collection" />

                    <View style={styles.summaryCard}>

                        <Ionicons
                            name="information-circle-outline"
                            size={28}
                            color={colors.primary}
                        />

                        <View style={styles.summaryContent}>

                            <Text style={styles.summaryTitle}>

                                Moyenne par playlist

                            </Text>

                            <Text style={styles.summaryValue}>

                                {averageSongs.toFixed(1).replace('.', ',')}

                            </Text>

                            <Text style={styles.summaryText}>

                                chansons par playlist en moyenne.

                            </Text>

                        </View>

                    </View>

                </View>

                {/* Informations sur les statistiques */}
                <View style={styles.infoContainer}>

                    <Ionicons
                        name="information-circle-outline"
                        size={20}
                        color={colors.textSecondary}
                    />

                    <Text style={styles.infoText}>

                        Les statistiques sont calculées à partir
                        de la bibliothèque du profil actif.
                        Une chanson présente dans plusieurs
                        playlists est comptée dans chacune d'elles.

                    </Text>

                </View>

            </ScrollView>

        </SafeAreaView>

    );

}

const createStyles = (colors) =>

    StyleSheet.create({

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        // Navigation
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 15,
            paddingVertical: 10,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },

        headerButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        headerTitle: {
            color: colors.text,
            fontSize: 20,
            fontWeight: 'bold',
        },

        content: {
            padding: 20,
            paddingBottom: 40,
        },

        title: {
            color: colors.text,
            fontSize: 28,
            fontWeight: 'bold',
        },

        subtitle: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 8,
            lineHeight: 22,
        },

        // Cartes de statistiques
        statsGrid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            rowGap: 12,
            marginTop: 25,
        },

        statCard: {
            width: '48%',
            backgroundColor: colors.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 15,
            minHeight: 155,
        },

        statTopRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
        },

        statIcon: {
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        statValue: {
            color: colors.text,
            fontSize: 32,
            fontWeight: 'bold',
            marginTop: 12,
        },

        statLabel: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 6,
            lineHeight: 19,
        },

        // Sections
        section: {
            marginTop: 30,
        },

        sectionDescription: {
            color: colors.textSecondary,
            fontSize: 13,
            marginBottom: 15,
        },

        // Graphique
        chartContainer: {
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 18,
            gap: 22,
            borderWidth: 1,
            borderColor: colors.border,
        },

        chartItem: {
            gap: 10,
        },

        chartItemHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
        },

        playlistNameContainer: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
        },

        colorIndicator: {
            width: 10,
            height: 10,
            borderRadius: 5,
        },

        playlistName: {
            flex: 1,
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },

        songCount: {
            color: colors.textSecondary,
            fontSize: 12,
        },

        barBackground: {
            height: 10,
            backgroundColor: colors.border,
            borderRadius: 5,
            overflow: 'hidden',
        },

        barFill: {
            height: '100%',
            borderRadius: 5,
        },

        // Résumé
        summaryCard: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 18,
            gap: 15,
            borderWidth: 1,
            borderColor: colors.border,
        },

        summaryContent: {
            flex: 1,
        },

        summaryTitle: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },

        summaryValue: {
            color: colors.primary,
            fontSize: 32,
            fontWeight: 'bold',
            marginVertical: 8,
        },

        summaryText: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 21,
        },

        // État vide
        emptyContainer: {
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 14,
            paddingVertical: 35,
            paddingHorizontal: 20,
            gap: 15,
        },

        emptyTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
        },

        emptyText: {
            color: colors.textSecondary,
            fontSize: 14,
            textAlign: 'center',
            lineHeight: 21,
        },

        primaryButton: {
            backgroundColor: colors.primary,
            paddingHorizontal: 24,
            paddingVertical: 13,
            borderRadius: 25,
        },

        primaryButtonText: {
            color: colors.background,
            fontSize: 15,
            fontWeight: 'bold',
        },

        // Informations
        infoContainer: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 25,
            paddingHorizontal: 5,
        },

        infoText: {
            flex: 1,
            color: colors.textSecondary,
            fontSize: 12,
            lineHeight: 19,
        },

    });
