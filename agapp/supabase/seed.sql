-- Демо-данные для локальной разработки / первого запуска
-- Порядок важен: бренды маркеров -> маркеры -> раскраска -> страницы -> палитра -> новости -> достижения

insert into public.marker_brands (name, sort_order) values
  ('GuangNa', 1), ('Languo', 2), ('Flysea', 3);

-- Немного маркеров GuangNa для демонстрации (реальную базу заполнять через админку)
insert into public.markers (brand_id, code, name, hex, hue_group, sort_order)
select b.id, v.code, v.name, v.hex, v.hue_group, v.sort_order
from public.marker_brands b,
(values
  ('Y03','Lemon Yellow', '#F7E017','yellow',1),
  ('Y15','Golden Yellow','#F5C518','yellow',2),
  ('O12','Orange',       '#F2871F','orange',1),
  ('R21','Fire Red',     '#D8342A','red',1),
  ('R29','Deep Red',     '#A8221C','red',2),
  ('P11','Pink',         '#F0A6C0','pink',1),
  ('V05','Violet',       '#8A5FB0','violet',1),
  ('B18','Sky Blue',     '#3E8EDE','blue',1),
  ('B27','Navy Blue',    '#1F3C73','blue',2),
  ('G09','Leaf Green',   '#4C9A4C','green',1),
  ('G22','Dark Green',   '#2E5E2E','green',2),
  ('BR04','Brown',       '#7A4B2A','brown',1),
  ('GR07','Gray',        '#9B9B9B','gray',1),
  ('BL01','Black',       '#1A1A1A','black',1)
) as v(code,name,hex,hue_group,sort_order)
where b.name = 'GuangNa';

insert into public.coloring_books (slug, title, description, status, is_new, sort_order) values
  ('kosmicheskiy-strannik', 'Космический странник', 'Раскраска по номерам, вдохновлённая образами культовой космической фантастики.', 'published', true, 1);

insert into public.coloring_book_purchase_links (book_id, label, url, sort_order)
select id, 'Ozon', 'https://ozon.ru', 1 from public.coloring_books where slug = 'kosmicheskiy-strannik';
insert into public.coloring_book_purchase_links (book_id, label, url, sort_order)
select id, 'Wildberries', 'https://wildberries.ru', 2 from public.coloring_books where slug = 'kosmicheskiy-strannik';

insert into public.pages (book_id, page_number, title, status, sort_order)
select id, 1, 'Страница 1', 'published', 1 from public.coloring_books where slug = 'kosmicheskiy-strannik';
insert into public.pages (book_id, page_number, title, status, sort_order)
select id, 2, 'Страница 2', 'published', 2 from public.coloring_books where slug = 'kosmicheskiy-strannik';

insert into public.official_palette_colors (page_id, color_number, code, hex, hue_group, sort_order)
select p.id, v.n, v.code, v.hex, v.hue_group, v.n
from public.pages p,
(values (1,'C1','#F7E017','yellow'),(2,'C2','#F2871F','orange'),(3,'C3','#D8342A','red'),
        (4,'C4','#3E8EDE','blue'),(5,'C5','#4C9A4C','green'),(6,'C6','#1A1A1A','black')) as v(n,code,hex,hue_group)
where p.page_number = 1 and p.book_id = (select id from public.coloring_books where slug='kosmicheskiy-strannik');

insert into public.news (title, content_md, status, published_at) values
  ('Запуск AMIGEEK.colors', 'Мы запустили цифровое приложение с ответами к раскраскам! Больше не нужно искать бумажные карточки.', 'published', now());

insert into public.achievements_definitions (code, title, description, condition_type, threshold, sort_order) values
  ('first_book_added', 'Начало пути', 'Добавьте первую раскраску в "Мои"', 'books_added', 1, 1),
  ('first_page_in_progress', 'Первые мазки', 'Начните первую страницу', 'pages_in_progress', 1, 2),
  ('first_page_completed', 'Есть первая!', 'Завершите первую страницу', 'pages_completed', 1, 3),
  ('five_pages_completed', 'Набираем обороты', 'Завершите 5 страниц', 'pages_completed', 5, 4),
  ('ten_pages_completed', 'Мастер кисти', 'Завершите 10 страниц', 'pages_completed', 10, 5),
  ('first_palette_created', 'Свой стиль', 'Создайте свою палитру', 'palettes_created', 1, 6),
  ('first_palette_published', 'Поделились', 'Опубликуйте палитру в сообществе', 'palettes_published', 1, 7),
  ('five_likes_on_palette', 'Народный выбор', 'Получите 5 лайков на одну палитру', 'palette_likes', 5, 8),
  ('five_books_added', 'Коллекционер', 'Добавьте 5 раскрасок в "Мои"', 'books_added', 5, 9),
  ('first_book_completed', 'Финал!', 'Завершите раскраску полностью', 'books_completed', 1, 10),
  ('five_favorites', 'Избранное собрано', 'Добавьте 5 элементов в избранное', 'favorites_count', 5, 11);
