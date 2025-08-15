// Gère les appels aux APIs externes (Jikan, AniList, etc.)

// Cache pour les requêtes API pour éviter de les répéter inutilement
const apiCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

async function fetchWithTimeout(resource, timeout = 5000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    
    try {
        const response = await fetch(resource, { signal: controller.signal });
        clearTimeout(id);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    } catch (error) {
        clearTimeout(id);
        throw error;
    }
}

async function fetchAniList(query, limit, timeout) {
    const anilistQuery = `
    query ($search: String, $perPage: Int) {
      Page(perPage: $perPage) {
        media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
          id
          idMal
          title {
            romaji
          }
          description(asHtml: false)
          coverImage {
            extraLarge
            large
          }
          episodes
          meanScore
          startDate {
            year
          }
          siteUrl
          genres
        }
      }
    }
    `;
    const variables = { search: query, perPage: limit };
    const url = 'https://graphql.anilist.co';
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        },
        body: JSON.stringify({ query: anilistQuery, variables })
    };

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    if (!response.ok) {
        throw new Error(`AniList API error! status: ${response.status}`);
    }
    return response.json();
}

export async function searchExternal(query, source) {
    const cacheKey = `external_search_${source}_${query}`;
    const cached = apiCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
        console.log("Résultats chargés depuis le cache.");
        return cached.data;
    }

    let results = [];
    if (source.startsWith('anilist')) {
        const anilistResult = await fetchAniList(query, 12, 5000);
        if (anilistResult.data) {
            results = anilistResult.data.Page.media.map(item => ({
                source: 'anilist',
                id: item.id,
                mal_id: item.idMal,
                title: item.title.romaji,
                image_url: item.coverImage?.extraLarge || item.coverImage?.large || '',
                episodes: item.episodes,
                score: item.meanScore ? (item.meanScore / 10).toFixed(2) : null,
                year: item.startDate?.year,
                url: item.siteUrl
            }));
        }
    } else { // Jikan
        const jikanResult = await fetchWithTimeout(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=12`);
        if(jikanResult.data){
            results = jikanResult.data.map(item => ({
                source: 'jikan',
                id: item.mal_id,
                mal_id: item.mal_id,
                title: item.title,
                image_url: item.images?.jpg?.large_image_url || '',
                episodes: item.episodes,
                score: item.score,
                year: item.year,
                url: item.url
            }));
        }
    }

    apiCache.set(cacheKey, { data: results, timestamp: Date.now() });
    return results;
}

export async function getAnimeDetails(animeName, source) {
    const cacheKey = `details_${source}_${animeName.toLowerCase()}`;
    const cached = apiCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
        return cached.data;
    }

    let details = null;
    if (source.startsWith('anilist')) {
        const anilistData = await fetchAniList(animeName, 1, 5000);
        if (anilistData.data && anilistData.data.Page.media.length > 0) {
            const item = anilistData.data.Page.media[0];
            details = {
                title: item.title.romaji,
                synopsis: item.description,
                score: item.meanScore ? (item.meanScore / 10).toFixed(2) : 'N/A',
                imageUrl: item.coverImage?.extraLarge || item.coverImage?.large,
                episodes: item.episodes,
                genres: item.genres ? item.genres.join(', ') : 'N/A'
            };
        }
    } else { // Jikan
        const searchUrl = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(animeName)}&limit=1`;
        const jikanData = await fetchWithTimeout(searchUrl);
        if (jikanData.data && jikanData.data.length > 0) {
            const item = jikanData.data[0];
            details = {
                title: item.title,
                synopsis: item.synopsis,
                score: item.score,
                imageUrl: item.images?.jpg?.large_image_url,
                episodes: item.episodes,
                genres: item.genres ? item.genres.map(g => g.name).join(', ') : 'N/A'
            };
        }
    }

    if(details){
        apiCache.set(cacheKey, { data: details, timestamp: Date.now() });
    }
    return details;
}

async function translateChunk(chunk) {
    if (!chunk || chunk.trim() === "") return "";
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|fr`;
    const data = await fetchWithTimeout(url, 10000); // Timeout plus long pour la traduction
    if (data.responseData && data.responseStatus === 200) {
        return data.responseData.translatedText;
    }
    throw new Error(data.responseDetails || "Erreur de l'API de traduction.");
}

export async function translateSynopsis(text) {
    if (!text) return "";
    const MAX_LENGTH = 480;

    if (text.length <= MAX_LENGTH) {
        return await translateChunk(text);
    }

    const sentences = text.match(/[^.!?]+[.!?]*/g) || [];
    let chunks = [];
    let currentChunk = "";

    for (const sentence of sentences) {
        if ((currentChunk + sentence).length > MAX_LENGTH) {
            chunks.push(currentChunk);
            currentChunk = sentence;
        } else {
            currentChunk += " " + sentence;
        }
    }
    if (currentChunk) chunks.push(currentChunk.trim());

    const translatedChunks = await Promise.all(chunks.map(chunk => translateChunk(chunk)));
    return translatedChunks.join(" ");
}
