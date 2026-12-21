const BLOG_POSTS = [
  {
    id: 1,
    tag: 'Wellness & Brews',
    title: 'Benefits of Coffee',
    readTime: '4 min read',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
    alt: 'Steaming cup of freshly brewed black coffee on a wooden table',
    excerpt:
      'From natural antioxidants to sharper focus, discover why your daily cup of quality Arabica coffee does more than just wake you up.',
    paragraphs: [
      'A morning cup of coffee is one of life’s simplest rituals, but modern nutrition science shows it also packs impressive health benefits. Freshly roasted coffee beans are rich in polyphenols—natural antioxidants that help protect cells against everyday oxidative stress.',
      'Moderate coffee consumption is closely linked to improved alertness, memory, and reaction time. Natural caffeine gently blocks adenosine receptors in the brain, helping you stay focused through busy mornings without the crash of sugary energy drinks.',
      'At Blue Bliss Cafe, we roast small batches of 100% specialty Arabica beans to preserve their delicate flavor compounds and natural antioxidants—so every sip tastes smooth and supports your daily vitality.'
    ]
  },
  {
    id: 2,
    tag: 'Cafe Culture',
    title: 'Popular Cafe Trends',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=80',
    alt: 'Iced cold brew coffee with creamy blue foam topping',
    excerpt:
      'Cold foam infusions, botanical lattes, and plant-based milks are reshaping what guests order at modern specialty cafes.',
    paragraphs: [
      'Today’s cafe experience goes far beyond a standard drip coffee. Guests are increasingly drawn to visually striking, flavor-forward drinks—like our signature Blueberry Cloud Cold Brew topped with velvety butterfly-pea sweet cream.',
      'Oat milk and almond milk have moved from niche alternatives to everyday favorites thanks to their creamy micro-foam texture. Meanwhile, ceremonial-grade Uji matcha and slow-steeped 18-hour cold brews continue to surge in popularity year-round.',
      'Pairing artisan beverages with warm, laminated pastries and savory sourdough melts turns an ordinary coffee break into a memorable moment—whether you relax in our cream-and-blue lounge or order online.'
    ]
  },
  {
    id: 3,
    tag: 'Food Tech',
    title: 'How Technology is Changing the Food Industry',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80',
    alt: 'Customer ordering cafe food and drinks seamlessly on a digital device',
    excerpt:
      'Smart online menus, real-time order tracking, and data-driven kitchen workflows are helping local cafes deliver fresher food faster.',
    paragraphs: [
      'Technology has transformed how neighborhood cafes connect with their communities. Mobile-friendly online menus allow guests to browse seasonal specials, apply promo codes, and place Cash on Delivery orders in seconds from anywhere.',
      'Behind the counter, digital order dashboards help baristas and bakers coordinate preparation times so hot espresso and flaky croissants leave the kitchen together at peak freshness—reducing food waste and wait times.',
      'At Blue Bliss Cafe, we combine human craftsmanship with clean, reliable digital ordering so you get the best of both worlds: artisan quality with modern convenience.'
    ]
  }
];

function renderBlogs() {
  const grid = document.getElementById('blog-grid');
  grid.innerHTML = BLOG_POSTS.map(
    post => `
    <article class="group card-hover bg-white dark:bg-bliss-900 rounded-3xl overflow-hidden border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col">
      <div class="h-52 overflow-hidden bg-bliss-100 dark:bg-bliss-800">
        <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.alt)}" class="w-full h-full object-cover img-zoom" onerror="this.src=FALLBACK_IMAGE" />
      </div>
      <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div class="flex items-center justify-between text-xs mb-2">
            <span class="font-bold text-bliss-700 dark:text-bliss-400 uppercase tracking-wider">${escapeHtml(post.tag)}</span>
            <span class="text-slate-400">${escapeHtml(post.readTime)}</span>
          </div>
          <h2 class="text-xl font-bold text-bliss-900 dark:text-white mb-2">${escapeHtml(post.title)}</h2>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(post.excerpt)}</p>
        </div>
        <button onclick="openBlogModal(${post.id})"
          class="self-start px-4 py-2 rounded-xl bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-200 font-semibold text-xs hover:bg-bliss-100 transition">
          Read Article →
        </button>
      </div>
    </article>`
  ).join('');
}

function openBlogModal(id) {
  const post = BLOG_POSTS.find(p => p.id === id);
  if (!post) return;
  document.getElementById('modal-blog-img').src = post.image;
  document.getElementById('modal-blog-img').alt = post.alt;
  document.getElementById('modal-blog-tag').textContent = post.tag;
  document.getElementById('modal-blog-title').textContent = post.title;
  document.getElementById('modal-blog-body').innerHTML = post.paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');
  document.getElementById('blog-modal').classList.remove('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
  renderBlogs();
  const modal = document.getElementById('blog-modal');
  document.getElementById('close-blog-modal').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});
