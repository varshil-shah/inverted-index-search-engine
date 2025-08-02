class InvertedIndex {
  constructor() {
    this.documents = new Map();
    this.index = new Map();
    this.termsFrequency = new Map();
    this.docIdCounter = 0;
  }

  /**
   * Converts to lowercase, remove punctuations, splits into terms
   * @param {string} text
   * @returns {string[]}
   */
  preprocessText(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((term) => term.length > 0)
      .filter((term) => term.length > 2);
  }

  /**
   * Create a new document with provided title and content & update index
   * @param {string} title
   * @param {string} content
   * @returns {number} docId
   */
  addDocument(title, content) {
    const docId = ++this.docIdCounter;
    this.documents.set(docId, { title, content });

    // combine title and content for indexing and (title gets more weight)
    const fullText = `${title} ${title} ${content}`;
    const terms = this.preprocessText(fullText);

    // Now, build inverted index for all terms
    terms.forEach((term) => {
      // check if the term is already added to index
      if (!this.index.has(term)) {
        this.index.set(term, new Set());
        this.termsFrequency.set(term, new Map());
      }

      this.index.get(term).add(docId);

      // update term frequency
      const termFreqMap = this.termsFrequency.get(term);
      termFreqMap.set(docId, (termFreqMap.get(docId) || 0) + 1);
    });
    console.log(this);

    return docId;
  }

  search(query) {
    const queryTerms = this.preprocessText(query);
    if (queryTerms.length === 0) return [];

    const docScores = new Map();

    queryTerms.forEach((term) => {
      if (this.index.has(term)) {
        const docsWithTerms = this.index.get(term);
        docsWithTerms.forEach((docId) => {
          const tf = this.termsFrequency.get(term).get(docId);
          const idf = Math.log(this.documents.size / docsWithTerms.size);
          const score = tf * idf;

          docScores.set(docId, (docScores.get(docId) || 0) + score);
        });
      }
    });

    console.log({ docScores });

    const results = Array.from(docScores.entries())
      .map(([docId, score]) => ({
        docId,
        score: Math.round(score * 100) / 100,
        document: this.documents.get(docId),
      }))
      .sort((a, b) => b.score - a.score);

    return results;
  }

  getStats() {
    let totalIndexEntries = 0;
    this.index.forEach((docSet) => {
      totalIndexEntries += docSet.size;
    });

    return {
      documentCount: this.documents.size,
      uniqueTerms: this.index.size,
      totalIndexEntries,
    };
  }

  clear() {
    this.documents.clear();
    this.index.clear();
    this.termsFrequency.clear();
    this.docIdCounter = 0;
  }
}

const searchEngine = new InvertedIndex();

const sampleDocuments = {
  tech: {
    title: "Introduction to Machine Learning",
    content:
      "Machine learning is a subset of artificial intelligence that enables computers to learn and make decisions from data without being explicitly programmed. It involves algorithms that can identify patterns in large datasets and make predictions or classifications based on those patterns.",
  },
  cooking: {
    title: "Classic Chocolate Chip Cookies Recipe",
    content:
      "This recipe creates perfectly chewy chocolate chip cookies. Mix butter, sugar, eggs, and vanilla. Add flour, baking soda, and salt. Fold in chocolate chips. Bake at 350°F for 10-12 minutes until golden brown edges appear.",
  },
  travel: {
    title: "Ultimate Guide to Traveling in Japan",
    content:
      "Japan offers incredible experiences from bustling Tokyo streets to serene Kyoto temples. Visit during cherry blossom season for stunning views. Try authentic sushi, ramen, and traditional tea ceremonies. Don't miss Mount Fuji and the bullet train experience.",
  },
  science: {
    title: "Climate Change and Ocean Temperatures",
    content:
      "Rising global temperatures are significantly impacting ocean ecosystems. Warmer seas affect marine life migration patterns, coral reef health, and sea level rise. Scientists monitor temperature changes to understand long-term environmental impacts and develop conservation strategies.",
  },
};

function addDocument() {
  const title = document.getElementById("docTitle").value.trim();
  const content = document.getElementById("docContent").value.trim();

  if (!title || !content) {
    alert("Please enter both title and content");
    return;
  }

  searchEngine.addDocument(title, content);

  // Clear inputs
  document.getElementById("docTitle").value = "";
  document.getElementById("docContent").value = "";

  updateUI();
}

function addSampleDoc(type) {
  const doc = sampleDocuments[type];
  searchEngine.addDocument(doc.title, doc.content);
  updateUI();
}

function clearDocuments() {
  searchEngine.clear();
  updateUI();
  clearResults();
}

function search() {
  const query = document.getElementById("searchQuery").value.trim();
  if (!query) {
    alert("Please enter a search query");
    return;
  }

  const results = searchEngine.search(query);
  displaySearchResults(results);
}

function clearResults() {
  document.getElementById("searchResults").innerHTML =
    '<div class="no-results">Enter a search query to see results</div>';
}

function updateUI() {
  updateStats();
  updateDocumentsList();
  updateIndexVisualization();
}

function updateStats() {
  const stats = searchEngine.getStats();
  document.getElementById("docCount").textContent = stats.documentCount;
  document.getElementById("termCount").textContent = stats.uniqueTerms;
  document.getElementById("indexSize").textContent = stats.totalIndexEntries;
}

function updateDocumentsList() {
  const container = document.getElementById("documentsList");

  if (searchEngine.documents.size === 0) {
    container.innerHTML =
      '<div class="no-results">No documents added yet. Add some documents to build the index!</div>';
    return;
  }

  let html = "";
  searchEngine.documents.forEach((doc, docId) => {
    html += `
                    <div class="document-item">
                        <div class="document-title">Doc ${docId}: ${
      doc.title
    }</div>
                        <div class="document-content">${doc.content.substring(
                          0,
                          100
                        )}${doc.content.length > 100 ? "..." : ""}</div>
                    </div>
                `;
  });
  container.innerHTML = html;
}

function updateIndexVisualization() {
  const container = document.getElementById("indexVisualization");

  if (searchEngine.index.size === 0) {
    container.innerHTML =
      '<div class="no-results">Index will appear here once you add documents</div>';
    return;
  }

  let html = "";
  const sortedTerms = Array.from(searchEngine.index.entries()).sort();

  sortedTerms.forEach(([term, docIds]) => {
    const docList = Array.from(docIds).sort((a, b) => a - b);
    const frequencies = docList
      .map((docId) => {
        const freq = searchEngine.termsFrequency.get(term).get(docId);
        return `Doc${docId}(${freq})`;
      })
      .join(", ");

    html += `
      <div class="index-term">
          <div class="term-name">"${term}"</div>
          <div class="term-docs">→ ${frequencies}</div>
      </div>
  `;
  });

  container.innerHTML = html;
}

function displaySearchResults(results) {
  const container = document.getElementById("searchResults");

  if (results.length === 0) {
    container.innerHTML =
      '<div class="no-results">No documents match your search query</div>';
    return;
  }

  let html = "";
  results.forEach((result) => {
    html += `
      <div class="result-item">
          <div class="result-score">${result.score}</div>
          <div class="document-title">${result.document.title}</div>
          <div class="document-content">${result.document.content}</div>
      </div>
  `;
  });

  container.innerHTML = html;
}

window.onload = function () {
  addSampleDoc("tech");
  addSampleDoc("cooking");
};
