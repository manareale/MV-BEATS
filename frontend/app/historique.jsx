
import {
    View,
    Text,
    Pressable,
    FlatList,
    StyleSheet,
    Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// Contextes
import { useTheme } from '../contexts/ThemeContext';
import { useHistory } from '../contexts/HistoryContext';
import { usePlayer } from '../contexts/PlayerContext';

// Composants réutilisables
import SongCard from '../components/SongCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';

export default function HistoryScreen() {

    const router = useRouter();

    const { colors } = useTheme();

    // Historique du profil actif
    const {
        historyEntries,
        totalListens,
        totalUniqueSongs,
        removeHistoryEntry,
        clearHistory,
    } = useHistory();

    // Lecture et pause
    const { playOrToggle } = usePlayer();

    const styles = createStyles(colors);

    // ==========================================
    // NAVIGATION
    // ==========================================

    // Retour à la page précédente
    const handleBack = () => {

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/profil');
        }

    };

    // Ouvrir les détails d'une chanson
    const handleSongPress = (song) => {

        router.push({
            pathname: '/chanson/[id]',
            params: {
                id: String(song.id),
            },
        });

    };

    // Lancer, mettre en pause ou reprendre une chanson
    const handlePlaySong = (song) => {

        playOrToggle(song);

    };

    // ==========================================
    // FORMATAGE DES DATES
    // ==========================================

    const formatDate = (dateString) => {

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) {
            return 'Date inconnue';
        }

        const formattedDate = date.toLocaleDateString(
            'fr-CA',
            {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
            }
        );

        const formattedTime = date.toLocaleTimeString(
            'fr-CA',
            {
                hour: '2-digit',
                minute: '2-digit',
            }
        );

        return `${formattedDate} à ${formattedTime}`;

    };

    // ==========================================
    // GESTION DE L'HISTORIQUE
    // ==========================================

    // Supprimer une entrée individuelle
    const handleRemoveEntry = (entry) => {

        Alert.alert(

            'Supprimer cette écoute',

            `Retirer "${entry.song.title}" de votre historique ?`,

            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Supprimer',
                    style: 'destructive',

                    onPress: () => {
                        removeHistoryEntry(entry.id);
                    },
                },
            ]

        );

    };

    // Effacer complètement l'historique
    const handleClearHistory = () => {

        if (historyEntries.length === 0) {
            return;
        }

        Alert.alert(

            'Effacer l’historique',

            'Voulez-vous supprimer tout votre historique de lecture ? Cette action est irréversible.',

            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Effacer',
                    style: 'destructive',
                    onPress: clearHistory,
                },
            ]

        );

    };

    // ==========================================
    // AFFICHAGE D'UNE ENTRÉE
    // ==========================================

    const renderHistoryEntry = ({ item }) => (

        <View style={styles.historyCard}>

            <SongCard
                song={item.song}
                onPress={handleSongPress}
                onPlay={handlePlaySong}
            />

            <View style={styles.historyFooter}>

                {/* Date et heure de lecture */}
                <View style={styles.dateContainer}>

                    <Ionicons
                        name="time-outline"
                        size={16}
                        color={colors.textSecondary}
                    />

                    <Text style={styles.dateText}>

                        {formatDate(item.listenedAt)}

                    </Text>

                </View>

                {/* Suppression individuelle */}
                <Pressable
                    style={styles.removeButton}
                    onPress={() => handleRemoveEntry(item)}
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Retirer ${item.song.title} de l'historique`
                    }
                >

                    <Ionicons
                        name="trash-outline"
                        size={20}
                        color={colors.error}
                    />

                </Pressable>

            </View>

        </View>

    );

    // ==========================================
    // EN-TÊTE DE LA LISTE
    // ==========================================

    const renderListHeader = () => (

        <View>

            <Text style={styles.title}>

                Vos écoutes récentes

            </Text>

            <Text style={styles.subtitle}>

                Retrouvez les chansons que vous avez écoutées.

            </Text>

            {/* Statistiques rapides */}
            <View style={styles.statsContainer}>

                {/* Nombre total de lectures */}
                <View style={styles.statCard}>

                    <Ionicons
                        name="headset-outline"
                        size={28}
                        color={colors.primary}
                    />

                    <Text style={styles.statValue}>

                        {totalListens}

                    </Text>

                    <Text style={styles.statLabel}>

                        Lectures

                    </Text>

                </View>

                {/* Nombre de chansons différentes */}
                <View style={styles.statCard}>

                    <Ionicons
                        name="musical-notes-outline"
                        size={28}
                        color={colors.primary}
                    />

                    <Text style={styles.statValue}>

                        {totalUniqueSongs}

                    </Text>

                    <Text style={styles.statLabel}>

                        Chansons différentes

                    </Text>

                </View>

            </View>

            <SectionHeader title="Historique de lecture" />

        </View>

    );

    // ==========================================
    // ÉTAT VIDE RÉUTILISABLE
    // ==========================================

    const renderEmptyHistory = () => (

        <EmptyState
            icon="time-outline"
            title="Aucun historique"
            message="Les chansons que vous lancez apparaîtront ici."
            buttonText="Explorer les chansons"
            onPress={() => router.navigate('/explorer')}
        />

    );

    // ==========================================
    // AFFICHAGE PRINCIPAL
    // ==========================================

    return (

        <SafeAreaView style={styles.container}>

            {/* Barre de navigation */}
            <View style={styles.header}>

                {/* Bouton retour */}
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

                    Historique

                </Text>

                {/* Effacer tout l'historique */}
                <Pressable
                    style={[
                        styles.headerButton,

                        historyEntries.length === 0 &&
                            styles.disabledButton,
                    ]}
                    onPress={handleClearHistory}
                    disabled={historyEntries.length === 0}
                    accessibilityRole="button"
                    accessibilityLabel="Effacer tout l'historique"
                    accessibilityState={{
                        disabled: historyEntries.length === 0,
                    }}
                >

                    <Ionicons
                        name="trash-outline"
                        size={24}
                        color={colors.error}
                    />

                </Pressable>

            </View>

            {/* Liste de l'historique */}
            <FlatList
                data={historyEntries}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderHistoryEntry}
                ListHeaderComponent={renderListHeader()}
                ListEmptyComponent={renderEmptyHistory()}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            />

        </SafeAreaView>

    );

}

// ==========================================
// STYLES DYNAMIQUES
// ==========================================

const createStyles = (colors) =>

    StyleSheet.create({

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        // En-tête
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

        disabledButton: {
            opacity: 0.3,
        },

        // Contenu
        content: {
            padding: 20,
            paddingBottom: 40,
            flexGrow: 1,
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
            lineHeight: 21,
        },

        // Statistiques
        statsContainer: {
            flexDirection: 'row',
            gap: 12,
            marginTop: 25,
            marginBottom: 30,
        },

        statCard: {
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            gap: 8,
        },

        statValue: {
            color: colors.text,
            fontSize: 28,
            fontWeight: 'bold',
        },

        statLabel: {
            color: colors.textSecondary,
            fontSize: 13,
        },

        // Carte d'une entrée
        historyCard: {
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 12,
            paddingBottom: 6,
        },

        historyFooter: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 12,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },

        // Date de lecture
        dateContainer: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },

        dateText: {
            color: colors.textSecondary,
            fontSize: 12,
            flexShrink: 1,
        },

        // Bouton de suppression
        removeButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

    });
