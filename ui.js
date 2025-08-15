// Gère les interactions avec le DOM (affichage, etc.)
import { userAnimeData, customGenres } from './state.js';

// --- CONSTANTES DOM ---
const mainContent = document.querySelector('main');
// ... (toutes les autres constantes DOM restent ici)

// --- FONCTION DE RENDU PRINCIPALE ---
export function renderApp() {
    // Cette fonction est le seul point d'entrée pour redessiner l'UI.
    // Elle lit l'état actuel depuis state.js et met à jour le DOM.
    console.log("Rendu complet de l'application...");
    renderAnimeSections();
}

// --- Fonctions de rendu "privées" (non exportées) ---

function renderAnimeSections() {
    mainContent.innerHTML = ''; // Nettoie le contenu existant
    const sortFilterControls = document.createElement('div');
    sortFilterControls.className = 'sort-filter-controls';
    sortFilterControls.innerHTML = `
        <select id="sortOrder">
            <option value="default">Ordre par défaut</option>
            <option value="alpha-asc">Nom (A-Z)</option>
            <option value="alpha-desc">Nom (Z-A)</option>
            <option value="rating-desc">Note (Meilleure)</option>
            <option value="rating-asc">Note (Moins bonne)</option>
        </select>
        <button id="resetFiltersBtn"><i class="fas fa-sync-alt"></i> Réinitialiser</button>
    `;
    mainContent.appendChild(sortFilterControls);

    const genresToRender = { ...customGenres, ...userAnimeData };
    for (const genre in genresToRender) {
        if(userAnimeData[genre]){
            const section = document.createElement('section');
            section.id = genre;
            section.className = 'anime-section lazy-load';
            section.dataset.genre = genre;
            if (customGenres[genre]) {
                section.classList.add('custom-genre-section');
                section.style.setProperty('--genre-color', customGenres[genre].color);
            }
            section.innerHTML = `<div class="anime-list-placeholder">Chargement de ${getGenreDisplayName(genre)}...</div>`;
            mainContent.appendChild(section);
        }
    }
    setupLazyLoading();
}

function renderAnimeList(genre) {
    const ul = document.getElementById(`${genre}-list`);
    if (!ul) return;
    ul.innerHTML = '';
    const animes = userAnimeData[genre] || [];
    if (animes.length === 0) {
        ul.innerHTML = `<li class="empty-list">Aucun anime dans cette liste.</li>`;
        return;
    }
    animes.forEach((anime, index) => {
        const li = document.createElement('li');
        li.dataset.name = anime.name;
        li.dataset.rating = anime.rating;
        li.innerHTML = `
            <span class="anime-name">${anime.name}</span>
            <div class="anime-controls">
                <div class="rating" data-anime-name="${anime.name}" data-genre="${genre}">
                    ${[5, 4, 3, 2, 1].map(star => `
                        <input type="radio" id="star${genre}-${index}-${star}" name="rating-${genre}-${index}" value="${star}" ${anime.rating === star ? 'checked' : ''}>
                        <label for="star${genre}-${index}-${star}"></label>
                    `).join('')}
                </div>
                <button class="delete-btn" title="Supprimer"><i class="fas fa-times"></i></button>
            </div>
        `;
        ul.appendChild(li);
    });
}

// ... (le reste des fonctions d'UI comme setupLazyLoading, openAnimeModal, showToast, etc. restent ici mais ne sont pas exportées si elles ne sont appelées que depuis ce fichier)
// Seules les fonctions qui doivent être appelées depuis main.js (comme renderApp, showToast, etc.) doivent être exportées.
