(function () {
  'use strict';

  var results = [
    {
      category: 'News',
      filter: 'news',
      title: 'Enrollment schedule for the second semester',
      destination: '../../index.php?type=news',
      excerpt: 'Short excerpt that shows where the word enrollment appears in the page content.',
      meta: 'Oct 5, 2026  ·  All Campuses',
    },
    {
      category: 'Documents',
      filter: 'documents',
      title: 'Online Enrollment Procedure',
      destination: '../../index.php?type=documents',
      excerpt: 'Step-by-step guide on enrollment for new and returning students.',
      meta: 'PDF  ·  1.1 MB',
    },
    {
      category: 'Events',
      filter: 'events',
      title: 'Enrollment Period for First Year Students',
      destination: '../../index.php?type=events',
      excerpt: 'Lingayen-Main Campus',
      meta: 'Nov 4, 2026',
    },
    {
      category: 'Announcements',
      filter: 'announcements',
      title: 'Reminder on submission of enrollment requirements',
      destination: '../../index.php?type=announcements',
      excerpt: 'Short excerpt that shows where the word enrollment appears in the notice.',
      meta: 'Sep 25, 2026  ·  Urdaneta',
    },
    {
      category: 'Academic Programs',
      filter: 'programs',
      title: 'BS Information Technology',
      destination: '../../index.php?type=programs',
      excerpt: 'Admission criteria and enrollment requirements for the program.',
      meta: 'College of Computing',
    },
  ];

  var params = new URLSearchParams(window.location.search);
  var filterOptions = ['all', 'news', 'announcements', 'events', 'documents', 'faculty', 'programs'];
  var requestedFilter = params.get('type');
  var query = (params.get('q') || 'enrollment').trim();
  var selectedFilter = filterOptions.indexOf(requestedFilter) === -1
    ? 'all'
    : requestedFilter;
  var input = document.getElementById('search-page-input');
  var summary = document.getElementById('search-results-summary');
  var panel = document.getElementById('search-results-panel');
  var resultsList = document.getElementById('search-results-list');
  var noResults = document.getElementById('search-no-results');
  var noResultsTitle = document.getElementById('search-no-results-title');
  var pagination = document.getElementById('search-pagination');
  var filterButtons = Array.prototype.slice.call(
    document.querySelectorAll('[data-filter]'),
  );

  function matchesQuery(result, terms) {
    var searchable = [
      result.category,
      result.title,
      result.excerpt,
      result.meta,
    ].join(' ').toLocaleLowerCase().split(/[^a-z0-9]+/);
    return terms.every(function (term) {
      return searchable.some(function (word) {
        return word.indexOf(term) === 0;
      });
    });
  }

  function createResultCard(result) {
    var article = document.createElement('article');
    var category = document.createElement('span');
    var title = document.createElement('h2');
    var titleLink = document.createElement('a');
    var excerpt = document.createElement('p');
    var meta = document.createElement('p');

    article.className = 'search-result-card';
    article.setAttribute('role', 'listitem');
    category.className = 'search-result-category';
    category.textContent = result.category;
    titleLink.href = result.destination;
    titleLink.textContent = result.title;
    title.appendChild(titleLink);
    excerpt.textContent = result.excerpt;
    meta.className = 'search-result-meta';
    meta.textContent = result.meta;
    article.append(category, title, excerpt, meta);
    return article;
  }

  function render() {
    var terms = query.toLocaleLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    var queryMatches = results.filter(function (result) {
      return matchesQuery(result, terms);
    });
    var matched = queryMatches.filter(function (result) {
      return selectedFilter === 'all' || result.filter === selectedFilter;
    });
    var hasResults = matched.length > 0;

    input.value = query;
    summary.textContent = matched.length + ' ' + (matched.length === 1 ? 'result' : 'results') +
      ' for “' + query + '”';
    summary.hidden = false;
    panel.hidden = false;
    resultsList.hidden = !hasResults;
    pagination.hidden = !hasResults;
    noResults.hidden = hasResults;
    noResultsTitle.textContent = 'No results found for “' + query + '”';

    filterButtons.forEach(function (button) {
      var filter = button.getAttribute('data-filter');
      var selected = filter === selectedFilter;
      var count = filter === 'all'
        ? queryMatches.length
        : queryMatches.filter(function (result) {
          return result.filter === filter;
        }).length;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      button.textContent = button.dataset.filterLabel + ' (' + count + ')';
    });

    resultsList.replaceChildren();
    matched.forEach(function (result) {
      resultsList.appendChild(createResultCard(result));
    });
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      selectedFilter = button.getAttribute('data-filter');
      render();
    });
  });

  document.getElementById('search-page-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var nextQuery = input.value.trim();
    var url = new URL(window.location.href);
    if (nextQuery) {
      url.searchParams.set('q', nextQuery);
    } else {
      url.searchParams.delete('q');
    }
    url.searchParams.delete('type');
    window.location.assign(url.toString());
  });

  render();
})();
