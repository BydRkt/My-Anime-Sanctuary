// Fichier principal de l'application (le chef d'orchestre)

import * as state from './state.js';
import * as ui from './ui.js';
import * as api from './api.js';

// --- INITIALISATION ---

document.addEventListener('DOMContentLoaded', initializeApp);

async function initializeApp() {
    state.loadCustomGenres();
    state.animeData = {
        "shonen": ["Dragon Ball", "Naruto", "One Piece"],
        "romance": ["Kaguya-Sama", "Your Lie in April"],
        "watchlater": []
    };
    state.loadUserAnimeData();

    ui.applySavedTheme();
    ui.renderApp(); // Appel unique à la fonction de rendu principale

    setupEventListeners();
    console.log("Application modulaire initialisée avec rendu centralisé !");
}

// --- GESTION DES ÉVÉNEMENTS ---

function setupEventListeners() {
    const main = document.querySelector('main');
    const header = document.querySelector('header');

    main.addEventListener('click', (e) => {
        const target = e.target;
        const animeLi = target.closest('li[data-name]');
        const genreSection = target.closest('.anime-section');
        const genre = genreSection ? genreSection.dataset.genre : null;

        if (target.closest('.delete-btn') && animeLi && genre) {
            handleDeleteAnime(genre, animeLi.dataset.name);
        }

        if (target.closest('.genre-add-btn') && genre) {
            const input = genreSection.querySelector('.genre-anime-input');
            handleAddAnime(genre, input.value);
            input.value = '';
        }
    });

    header.addEventListener('click', (e) => {
        if (e.target.closest('#themeToggleBtn')) {
            const newTheme = ui.toggleThemeUI();
            localStorage.setItem('theme', newTheme);
        }
    });

    main.addEventListener('change', (e) => {
        const target = e.target;
        if (target.matches('.rating input[type="radio"]')) {
            const animeLi = target.closest('li[data-name]');
            const genre = target.closest('.anime-section').dataset.genre;
            const animeName = animeLi.dataset.name;
            const newRating = parseInt(target.value, 10);
            
            const anime = state.userAnimeData[genre].find(a => a.name === animeName);
            if(anime) {
                anime.rating = newRating;
                state.saveUserAnimeData();
                // Pas besoin de redessiner ici car la note est visuellement mise à jour par le CSS (:checked)
            }
        }
    });

    window.addEventListener('scroll', ui.toggleBackToTopButton);
    const backToTopBtn = document.getElementById('backToTopBtn');
    if(backToTopBtn) backToTopBtn.addEventListener('click', ui.scrollToTop);
}

// --- LOGIQUE DE GESTION (Handlers) ---

function handleDeleteAnime(genre, animeName) {
    ui.showToast(`Supprimer "${animeName}" ?`, 'confirm', () => {
        const animes = state.userAnimeData[genre];
        const index = animes.findIndex(a => a.name === animeName);
        if (index > -1) {
            animes.splice(index, 1);
            state.saveUserAnimeData();
            ui.renderApp(); // On redessine toute l'application
            ui.showToast(`"${animeName}" a été supprimé.`, 'info');
        }
    });
}

function handleAddAnime(genre, animeName) {
    animeName = animeName.trim();
    if (!animeName) {
        ui.showToast('Le nom de l\'anime ne peut pas être vide.', 'error');
        return;
    }

    const animes = state.userAnimeData[genre];
    if (animes.some(a => a.name.toLowerCase() === animeName.toLowerCase())) {
        ui.showToast('Cet anime est déjà dans la liste.', 'warning');
        return;
    }

    animes.push({ name: animeName, rating: 0 });
    state.saveUserAnimeData();
    ui.renderApp(); // On redessine toute l'application
    ui.showToast(`"${animeName}" ajouté !`, 'success');
}