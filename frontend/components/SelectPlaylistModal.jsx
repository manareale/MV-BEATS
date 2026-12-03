
import {
    View,
    Text,
    Image,
    Pressable,
    FlatList,
    Modal,
    StyleSheet,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../contexts/ThemeContext';
import { useLibrary } from '../contexts/LibraryContext';

export default function SelectPlaylistModal({
    visible,
    song,
    onClose,
    onCreatePlaylist,
}) {

    const { colors } = useTheme();

    const {
        playlists,
        addSongToPlaylist,
        isSongInPlaylist,
    } = useLibrary();

    const styles = createStyles(colors);

    // Ajouter la chanson à la playlist sélectionnée
    const handleAddToPlaylist = (playlist) => {

        if (!song) {
            return;
        }

        // Empêcher les doublons
        if (isSongInPlaylist(playlist.id, song.id)) {
            return;
        }

        addSongToPlaylist(
            playlist.id,
            song.id
        );

    };

    // Afficher une playlist
    const renderPlaylist = ({ item }) => {

        const alreadyAdded =
            isSongInPlaylist(item.id, song.id);

        return (
            <Pressable
                style={({ pressed }) => [
                    styles.playlistRow,
                    {
                        opacity: pressed ? 0.7 : 1,
                    },
                ]}
                onPress={() => handleAddToPlaylist(item)}
                disabled={alreadyAdded}
                accessibilityRole="button"
                accessibilityLabel={
                    alreadyAdded
                        ? `${item.name}, chanson déjà ajoutée`
                        : `Ajouter à ${item.name}`
                }
                accessibilityState={{
                    disabled: alreadyAdded,
                }}
            >

                {/* Pochette de la playlist */}
                {item.image ? (

                    <Image
                        source={{ uri: item.image }}
                        style={styles.playlistImage}
                    />

                ) : (

                    <View
                        style={[
                            styles.playlistPlaceholder,
                            {
                                backgroundColor:
                                    item.color || colors.card,
                            },
                        ]}
                    >

                        <Ionicons
                            name="musical-notes"
                            size={27}
                            color="#FFFFFF"
                        />

                    </View>

                )}

                {/* Informations de la playlist */}
                <View style={styles.playlistInfo}>

                    <Text
                        style={styles.playlistName}
                        numberOfLines={1}
                    >
                        {item.name}
                    </Text>

                    <Text style={styles.playlistCount}>

                        {item.songIds.length}{' '}

                        {item.songIds.length === 1
                            ? 'chanson'
                            : 'chansons'}

                    </Text>

                    {alreadyAdded && (

                        <Text style={styles.addedText}>
                            Déjà ajoutée
                        </Text>

                    )}

                </View>

                {/* Indicateur d'ajout */}
                <Ionicons
                    name={
                        alreadyAdded
                            ? 'checkmark-circle'
                            : 'add-circle-outline'
                    }
                    size={30}
                    color={colors.primary}
                />

            </Pressable>
        );

    };

    if (!song) {
        return null;
    }

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >

            <SafeAreaView style={styles.container}>

                {/* En-tête */}
                <View style={styles.header}>

                    <Pressable
                        style={styles.headerButton}
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Fermer"
                    >

                        <Ionicons
                            name="close"
                            size={28}
                            color={colors.text}
                        />

                    </Pressable>

                    <Text style={styles.headerTitle}>
                        Ajouter à une playlist
                    </Text>

                    <View style={styles.headerButton} />

                </View>

                {/* Chanson sélectionnée */}
                <View style={styles.songContainer}>

                    {song.image ? (

                        <Image
                            source={{ uri: song.image }}
                            style={styles.songImage}
                        />

                    ) : (

                        <View style={styles.songPlaceholder}>

                            <Ionicons
                                name="musical-notes"
                                size={30}
                                color={colors.primary}
                            />

                        </View>

                    )}

                    <View style={styles.songInfo}>

                        <Text
                            style={styles.songTitle}
                            numberOfLines={1}
                        >
                            {song.title}
                        </Text>

                        <Text style={styles.songArtist}>
                            {song.artist}
                        </Text>

                    </View>

                </View>

                <Text style={styles.sectionTitle}>
                    Mes playlists
                </Text>

                <Text style={styles.description}>
                    Sélectionnez les playlists dans lesquelles
                    vous souhaitez ajouter cette chanson.
                </Text>

                {/* Liste des playlists */}
                <FlatList
                    data={playlists}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderPlaylist}
                    extraData={song.id}
                    contentContainerStyle={
                        styles.listContent
                    }
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={

                        <View style={styles.emptyContainer}>

                            <Ionicons
                                name="musical-notes-outline"
                                size={70}
                                color={colors.textSecondary}
                            />

                            <Text style={styles.emptyTitle}>
                                Aucune playlist
                            </Text>

                            <Text style={styles.emptyText}>
                                Créez une playlist pour pouvoir
                                y ajouter cette chanson.
                            </Text>

                        </View>

                    }
                />

                {/* Pied de page */}
                <View style={styles.footer}>

                    <Pressable
                        style={styles.createButton}
                        onPress={onCreatePlaylist}
                        accessibilityRole="button"
                    >

                        <Ionicons
                            name="add-circle-outline"
                            size={23}
                            color={colors.primary}
                        />

                        <Text style={styles.createButtonText}>
                            Créer une playlist
                        </Text>

                    </Pressable>

                    <Pressable
                        style={styles.doneButton}
                        onPress={onClose}
                        accessibilityRole="button"
                    >

                        <Text style={styles.doneButtonText}>
                            Terminer
                        </Text>

                    </Pressable>

                </View>

            </SafeAreaView>

        </Modal>
    );
}

const createStyles = (colors) =>
    StyleSheet.create({

        container: {
            flex: 1,
            backgroundColor: colors.background,
        },

        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            paddingVertical: 10,
        },

        headerButton: {
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },

        headerTitle: {
            flex: 1,
            color: colors.text,
            fontSize: 18,
            fontWeight: '600',
            textAlign: 'center',
        },

        // Chanson sélectionnée
        songContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 15,
            marginHorizontal: 20,
            marginTop: 15,
            gap: 12,
        },

        songImage: {
            width: 65,
            height: 65,
            borderRadius: 10,
        },

        songPlaceholder: {
            width: 65,
            height: 65,
            borderRadius: 10,
            backgroundColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center',
        },

        songInfo: {
            flex: 1,
        },

        songTitle: {
            color: colors.text,
            fontSize: 18,
            fontWeight: 'bold',
        },

        songArtist: {
            color: colors.textSecondary,
            fontSize: 14,
            marginTop: 5,
        },

        sectionTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            marginHorizontal: 20,
            marginTop: 25,
        },

        description: {
            color: colors.textSecondary,
            fontSize: 14,
            lineHeight: 20,
            marginHorizontal: 20,
            marginTop: 8,
            marginBottom: 15,
        },

        listContent: {
            paddingHorizontal: 20,
            paddingBottom: 20,
            flexGrow: 1,
        },

        // Playlist
        playlistRow: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 12,
            marginBottom: 10,
            gap: 12,
        },

        playlistImage: {
            width: 60,
            height: 60,
            borderRadius: 10,
        },

        playlistPlaceholder: {
            width: 60,
            height: 60,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
        },

        playlistInfo: {
            flex: 1,
        },

        playlistName: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },

        playlistCount: {
            color: colors.textSecondary,
            fontSize: 13,
            marginTop: 4,
        },

        addedText: {
            color: colors.primary,
            fontSize: 12,
            fontWeight: '500',
            marginTop: 4,
        },

        // État vide
        emptyContainer: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 40,
            paddingHorizontal: 20,
            gap: 15,
        },

        emptyTitle: {
            color: colors.text,
            fontSize: 22,
            fontWeight: 'bold',
            textAlign: 'center',
        },

        emptyText: {
            color: colors.textSecondary,
            fontSize: 15,
            textAlign: 'center',
            lineHeight: 22,
        },

        // Pied de page
        footer: {
            padding: 20,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            gap: 12,
        },

        createButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 14,
            gap: 10,
        },

        createButtonText: {
            color: colors.primary,
            fontSize: 15,
            fontWeight: '600',
        },

        doneButton: {
            backgroundColor: colors.primary,
            borderRadius: 25,
            paddingVertical: 15,
            alignItems: 'center',
            justifyContent: 'center',
        },

        doneButtonText: {
            color: colors.background,
            fontSize: 16,
            fontWeight: 'bold',
        },

    });
