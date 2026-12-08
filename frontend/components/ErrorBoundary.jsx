
import { Component } from 'react';

import { SafeAreaView } from 'react-native-safe-area-context';

// Composant réutilisable
import ErrorState from './ErrorState';

export default class ErrorBoundary extends Component {

    constructor(props) {

        super(props);

        // État initial
        this.state = {
            hasError: false,
        };

    }

    // ==========================================
    // DÉTECTION D'UNE ERREUR
    // ==========================================

    static getDerivedStateFromError() {

        // Déclenche l'affichage de l'interface d'erreur
        return {
            hasError: true,
        };

    }

    // ==========================================
    // JOURNALISATION
    // ==========================================

    componentDidCatch(error, errorInfo) {

        // Afficher les détails uniquement en développement
        if (__DEV__) {

            console.error(
                '[MV Beats] Erreur inattendue :',
                error
            );

            console.error(
                '[MV Beats] Composants concernés :',
                errorInfo.componentStack
            );

        }

    }

    // ==========================================
    // RÉINITIALISATION
    // ==========================================

    handleRetry = () => {

        this.setState({
            hasError: false,
        });

    };

    // ==========================================
    // AFFICHAGE
    // ==========================================

    render() {

        // Une erreur a été détectée
        if (this.state.hasError) {

            return (

                <SafeAreaView style={{ flex: 1 }}>

                    <ErrorState
                        icon="alert-circle-outline"
                        title="Une erreur inattendue est survenue"
                        message="MV Beats a rencontré un problème. Veuillez réessayer."
                        buttonText="Réessayer"
                        onRetry={this.handleRetry}
                        fullScreen={true}
                    />

                </SafeAreaView>

            );

        }

        // Fonctionnement normal de l'application
        return this.props.children;

    }

}
