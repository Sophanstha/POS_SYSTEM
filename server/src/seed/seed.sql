INSERT INTO
    categories (name)
VALUES
    ('Coffee'),
    ('Food'),
    ('Drinks') ON CONFLICT (name) DO NOTHING;

INSERT INTO
    menu_items (category_id, name, description, price)
VALUES
    (
        1,
        'Espresso',
        'Strong single shot of espresso',
        150.00
    ),
    (
        1,
        'Cappuccino',
        'Espresso with steamed milk and foam',
        250.00
    ),
    (
        1,
        'Latte',
        'Espresso with lots of steamed milk',
        280.00
    ),
    (
        1,
        'Cold Brew',
        'Slow-steeped cold coffee, served over ice',
        320.00
    ),
    (
        2,
        'Club Sandwich',
        'Triple-decker with chicken, egg and veggies',
        450.00
    ),
    (
        2,
        'Veg Burger',
        'Crispy veggie patty with fresh toppings',
        380.00
    ),
    (
        2,
        'Chocolate Cake',
        'Rich moist chocolate slice',
        280.00
    ),
    (
        3,
        'Mango Smoothie',
        'Fresh Nepali mango blended with milk',
        320.00
    ),
    (
        3,
        'Lemon Soda',
        'Chilled lemon soda with mint',
        180.00
    ),
    (
        3,
        'Masala Chai',
        'Spiced milk tea Nepali style',
        120.00
    ) ON CONFLICT DO NOTHING;

INSERT INTO
    cafe_tables (table_number, capacity)
VALUES
    (1, 2),
    (2, 4),
    (3, 4),
    (4, 6),
    (5, 2) ON CONFLICT (table_number) DO NOTHING;