// CampusBite demo data. All restaurants and dishes are invented for the prototype.
// Restaurant: id, name, cuisine, rating (all users), campus (verified-student rating), km, prep (min),
// fee (delivery fee before Student Rewards), pack (packaging), open [fromHour, toHour] (toHour may pass 24)
// Dish: [name, price, diet v|e|n, jain 0/1, vrat 0/1, category, filling 1-5, tags]
(function (g) {
  const R = [
    { id: 'hkd', name: 'Hostel Ka Dhaba', cuisine: 'North Indian', rating: 4.3, campus: 4.6, km: 1.2, prep: 15, fee: 25, pack: 10, open: [11, 24],
      d: [['Dal Makhani + 4 Roti', 139, 'v', 0, 0, 'thali', 5, 'comfort homestyle'], ['Rajma Chawal', 119, 'v', 0, 0, 'rice', 5, 'comfort homestyle'],
          ['Chole Bhature', 129, 'v', 0, 0, 'north', 5, 'spicy'], ['Paneer Butter Masala + 3 Roti', 179, 'v', 0, 0, 'thali', 5, 'protein'],
          ['Egg Curry + Rice', 139, 'e', 0, 0, 'rice', 5, 'protein spicy'], ['Butter Chicken + 3 Roti', 219, 'n', 0, 0, 'thali', 5, 'protein'],
          ['Jeera Rice + Dal Tadka', 109, 'v', 0, 0, 'rice', 4, 'comfort light']] },
    { id: 'bb', name: 'Biryani Bros', cuisine: 'Biryani', rating: 4.4, campus: 4.5, km: 2.1, prep: 18, fee: 30, pack: 15, open: [12, 24],
      d: [['Chicken Dum Biryani', 199, 'n', 0, 0, 'biryani', 5, 'spicy protein'], ['Egg Biryani', 159, 'e', 0, 0, 'biryani', 5, 'spicy'],
          ['Veg Dum Biryani', 149, 'v', 0, 0, 'biryani', 4, 'spicy'], ['Paneer Biryani', 179, 'v', 0, 0, 'biryani', 5, 'spicy protein'],
          ['Chicken 65 (8 pc)', 169, 'n', 0, 0, 'snack', 3, 'spicy protein'], ['Raita', 39, 'v', 0, 0, 'side', 1, 'light']] },
    { id: 'mm', name: 'Momo Mama', cuisine: 'Tibetan', rating: 4.2, campus: 4.4, km: 0.9, prep: 12, fee: 20, pack: 10, open: [12, 23],
      d: [['Veg Steamed Momos (8)', 79, 'v', 0, 0, 'momos', 2, 'light'], ['Paneer Momos (8)', 99, 'v', 0, 0, 'momos', 3, 'protein'],
          ['Chicken Steamed Momos (8)', 109, 'n', 0, 0, 'momos', 3, 'protein'], ['Chicken Fried Momos (8)', 119, 'n', 0, 0, 'momos', 3, 'spicy'],
          ['Veg Thukpa', 119, 'v', 0, 0, 'noodles', 4, 'comfort light'], ['Chilli Paneer Momos (8)', 129, 'v', 0, 0, 'momos', 3, 'spicy']] },
    { id: 'mp', name: 'Maggi Point', cuisine: 'Snacks', rating: 4.1, campus: 4.5, km: 0.5, prep: 8, fee: 15, pack: 5, open: [16, 27],
      d: [['Masala Maggi', 59, 'v', 0, 0, 'maggi', 2, 'comfort spicy late'], ['Cheese Maggi', 79, 'v', 0, 0, 'maggi', 3, 'comfort late'],
          ['Egg Maggi', 79, 'e', 0, 0, 'maggi', 3, 'comfort protein late'], ['Veg Atta Maggi', 69, 'v', 0, 0, 'maggi', 2, 'light late'],
          ['Bread Omelette', 59, 'e', 0, 0, 'snack', 3, 'protein late'], ['Masala Chai', 20, 'v', 1, 0, 'drink', 1, 'late'],
          ['Cold Coffee', 69, 'v', 1, 0, 'drink', 1, 'sweet late']] },
    { id: 'dc', name: 'Dosa Corner', cuisine: 'South Indian', rating: 4.3, campus: 4.4, km: 1.5, prep: 12, fee: 20, pack: 10, open: [7, 22],
      d: [['Masala Dosa', 89, 'v', 0, 0, 'south', 4, 'light'], ['Idli Sambar (4)', 69, 'v', 0, 0, 'south', 3, 'light healthy'],
          ['Mysore Masala Dosa', 109, 'v', 0, 0, 'south', 4, 'spicy'], ['Uttapam', 99, 'v', 0, 0, 'south', 4, 'light'],
          ['Plain Dosa (Jain)', 79, 'v', 1, 0, 'south', 3, 'light'], ['Curd Rice', 79, 'v', 1, 0, 'rice', 3, 'light comfort'],
          ['Filter Coffee', 30, 'v', 1, 0, 'drink', 1, '']] },
    { id: 'nok', name: 'Night Owl Kitchen', cuisine: 'Late night', rating: 4.0, campus: 4.3, km: 1.0, prep: 12, fee: 20, pack: 10, open: [19, 28],
      d: [['Aloo Paratha (2) + Curd', 99, 'v', 0, 0, 'paratha', 5, 'comfort late'], ['Paneer Paratha (2)', 129, 'v', 0, 0, 'paratha', 5, 'protein late'],
          ['Egg Fried Rice', 119, 'e', 0, 0, 'chinese', 4, 'late'], ['Chicken Roll', 99, 'n', 0, 0, 'roll', 3, 'late spicy'],
          ['Paneer Roll', 99, 'v', 0, 0, 'roll', 3, 'late'], ['Veg Hakka Noodles', 109, 'v', 0, 0, 'chinese', 4, 'late spicy'],
          ['Chocolate Shake', 89, 'v', 0, 0, 'dessert', 2, 'sweet late']] },
    { id: 'gkk', name: 'Ghar Ka Khana', cuisine: 'Home-style thali', rating: 4.5, campus: 4.7, km: 1.8, prep: 15, fee: 25, pack: 10, open: [11, 22],
      d: [['Mini Veg Thali', 129, 'v', 0, 0, 'thali', 5, 'comfort homestyle'], ['Full Veg Thali', 169, 'v', 0, 0, 'thali', 5, 'comfort homestyle'],
          ['Dal Khichdi', 99, 'v', 0, 0, 'khichdi', 4, 'comfort light homestyle healthy'], ['Jain Thali', 149, 'v', 1, 0, 'thali', 5, 'comfort homestyle'],
          ['Sabudana Khichdi', 99, 'v', 1, 1, 'khichdi', 4, 'light'], ['Vrat Thali', 159, 'v', 1, 1, 'thali', 5, 'comfort'],
          ['Chicken Curry Thali', 199, 'n', 0, 0, 'thali', 5, 'protein homestyle']] },
    { id: 'pp', name: 'Pizza Pit', cuisine: 'Pizza', rating: 4.0, campus: 4.1, km: 2.4, prep: 18, fee: 30, pack: 20, open: [12, 24],
      d: [['Margherita (7")', 129, 'v', 0, 0, 'pizza', 3, ''], ['Farmhouse (7")', 179, 'v', 0, 0, 'pizza', 4, ''],
          ['Paneer Tikka Pizza (7")', 199, 'v', 0, 0, 'pizza', 4, 'spicy'], ['Chicken Pepperoni (7")', 229, 'n', 0, 0, 'pizza', 4, ''],
          ['Garlic Bread', 89, 'v', 0, 0, 'snack', 2, ''], ['Choco Lava Cake', 79, 'e', 0, 0, 'dessert', 1, 'sweet']] },
    { id: 'rr', name: 'Roll Republic', cuisine: 'Rolls', rating: 4.2, campus: 4.4, km: 1.1, prep: 10, fee: 20, pack: 10, open: [12, 25],
      d: [['Egg Roll', 69, 'e', 0, 0, 'roll', 3, ''], ['Double Egg Chicken Roll', 119, 'n', 0, 0, 'roll', 4, 'protein'],
          ['Paneer Tikka Roll', 109, 'v', 0, 0, 'roll', 3, 'spicy'], ['Veg Roll', 69, 'v', 0, 0, 'roll', 2, ''],
          ['Chicken Seekh Roll', 129, 'n', 0, 0, 'roll', 4, 'spicy protein']] },
    { id: 'gb', name: 'Green Bowl', cuisine: 'Healthy', rating: 4.3, campus: 4.2, km: 2.0, prep: 12, fee: 25, pack: 15, open: [8, 22],
      d: [['Paneer Rice Bowl', 149, 'v', 0, 0, 'bowl', 5, 'protein healthy'], ['Chicken Protein Bowl', 189, 'n', 0, 0, 'bowl', 5, 'protein healthy'],
          ['Sprouts Chaat', 79, 'v', 1, 0, 'snack', 2, 'healthy light'], ['Egg White Wrap', 119, 'e', 0, 0, 'roll', 3, 'protein healthy'],
          ['Fruit Bowl', 89, 'v', 1, 1, 'dessert', 1, 'healthy light sweet'], ['Rajma Quinoa Bowl', 159, 'v', 0, 0, 'bowl', 5, 'protein healthy']] },
    { id: 'mmh', name: 'Mithai Mahal', cuisine: 'Sweets', rating: 4.4, campus: 4.5, km: 1.6, prep: 6, fee: 20, pack: 10, open: [9, 23],
      d: [['Gulab Jamun (2)', 49, 'v', 0, 1, 'dessert', 1, 'sweet'], ['Rasgulla (2)', 49, 'v', 1, 1, 'dessert', 1, 'sweet'],
          ['Kesar Lassi', 69, 'v', 1, 1, 'drink', 2, 'sweet'], ['Rabri Jalebi', 89, 'v', 0, 0, 'dessert', 2, 'sweet'],
          ['Samosa (2) + Chutney', 39, 'v', 0, 0, 'snack', 2, 'spicy'], ['Kachori Sabzi', 59, 'v', 0, 0, 'snack', 3, 'spicy']] },
    { id: 'we', name: 'Wok Express', cuisine: 'Chinese', rating: 4.1, campus: 4.2, km: 1.7, prep: 14, fee: 25, pack: 15, open: [12, 24],
      d: [['Veg Fried Rice', 109, 'v', 0, 0, 'chinese', 4, ''], ['Chilli Chicken + Fried Rice', 189, 'n', 0, 0, 'chinese', 5, 'spicy protein'],
          ['Veg Manchurian + Noodles', 149, 'v', 0, 0, 'chinese', 5, 'spicy'], ['Schezwan Noodles', 119, 'v', 0, 0, 'chinese', 4, 'spicy'],
          ['Chilli Paneer Dry', 159, 'v', 0, 0, 'chinese', 3, 'spicy protein']] },
    { id: 'pg', name: 'Paratha Gully', cuisine: 'Parathas', rating: 4.3, campus: 4.6, km: 1.3, prep: 12, fee: 20, pack: 10, open: [7, 23],
      d: [['Aloo Pyaaz Paratha (2)', 89, 'v', 0, 0, 'paratha', 5, 'comfort'], ['Gobhi Paratha (2)', 89, 'v', 0, 0, 'paratha', 5, 'comfort'],
          ['Paneer Paratha (2)', 119, 'v', 0, 0, 'paratha', 5, 'protein'], ['Egg Paratha (2)', 99, 'e', 0, 0, 'paratha', 5, 'protein'],
          ['Poha', 49, 'v', 0, 0, 'snack', 3, 'light'], ['Plain Paratha (Jain) + Curd', 79, 'v', 1, 0, 'paratha', 4, 'comfort'],
          ['Gulab Jamun (2)', 29, 'v', 0, 0, 'dessert', 1, 'sweet'], ['Sweet Lassi', 39, 'v', 0, 0, 'drink', 2, 'sweet']] },
    { id: 'bgb', name: 'Burger Barn', cuisine: 'Burgers', rating: 3.9, campus: 4.0, km: 2.2, prep: 10, fee: 25, pack: 15, open: [11, 24],
      d: [['Aloo Tikki Burger', 69, 'v', 0, 0, 'burger', 2, ''], ['Paneer Burger', 109, 'v', 0, 0, 'burger', 3, ''],
          ['Chicken Burger', 119, 'n', 0, 0, 'burger', 3, ''], ['Burger + Fries Combo', 149, 'v', 0, 0, 'burger', 4, ''],
          ['Peri Peri Fries', 79, 'v', 0, 0, 'snack', 2, 'spicy']] },
    { id: 'ss', name: 'Shake Station', cuisine: 'Shakes & desserts', rating: 4.2, campus: 4.3, km: 1.4, prep: 6, fee: 20, pack: 10, open: [11, 25],
      d: [['Oreo Shake', 99, 'v', 0, 0, 'dessert', 2, 'sweet'], ['Meethi Lassi', 59, 'v', 1, 1, 'drink', 2, 'sweet'],
          ['Brownie with Ice Cream', 109, 'e', 0, 0, 'dessert', 2, 'sweet'], ['Mango Shake', 89, 'v', 1, 1, 'drink', 2, 'sweet'],
          ['Kulfi Falooda', 99, 'v', 0, 0, 'dessert', 2, 'sweet']] },
    { id: 'bob', name: 'Bong Bites', cuisine: 'Bengali', rating: 4.4, campus: 4.5, km: 1.9, prep: 15, fee: 25, pack: 10, open: [11, 22],
      d: [['Fish Curry + Rice', 169, 'n', 0, 0, 'rice', 5, 'homestyle'], ['Egg Kosha + Rice', 139, 'e', 0, 0, 'rice', 5, 'homestyle spicy'],
          ['Veg Thali (Bengali)', 129, 'v', 0, 0, 'thali', 5, 'homestyle comfort'], ['Kathi Roll (Egg)', 79, 'e', 0, 0, 'roll', 3, ''],
          ['Mishti Doi', 49, 'v', 0, 1, 'dessert', 1, 'sweet'], ['Luchi Aloo Dum', 89, 'v', 0, 0, 'north', 4, 'comfort']] },
  ];

  const dishes = [];
  R.forEach((r) => r.d.forEach(([name, price, diet, jain, vrat, cat, fill, tags], i) => {
    dishes.push({ id: r.id + i, rid: r.id, name, price, diet, jain: !!jain, vrat: !!vrat, cat, fill, tags: tags ? tags.split(' ') : [] });
  }));
  const restaurants = Object.fromEntries(R.map(({ d, ...r }) => [r.id, r]));

  // Sample hostel mess menu (one week). Times are the mess serving windows.
  const messTimes = { breakfast: [7 * 60 + 30, 9 * 60 + 30], lunch: [12 * 60 + 30, 14 * 60 + 30], snacks: [17 * 60, 18 * 60], dinner: [20 * 60, 22 * 60] };
  const sampleMess = {
    Mon: { breakfast: 'Poha, Chai', lunch: 'Rajma, Rice, Roti', snacks: 'Samosa', dinner: 'Lauki Chana, Dal, Roti' },
    Tue: { breakfast: 'Aloo Paratha, Curd', lunch: 'Kadhi Pakoda, Rice', snacks: 'Bread Pakoda', dinner: 'Paneer Masala, Roti, Rice' },
    Wed: { breakfast: 'Upma, Chai', lunch: 'Tinda Masala, Dal, Rice', snacks: 'Biscuits', dinner: 'Egg Curry / Mix Veg, Rice' },
    Thu: { breakfast: 'Idli Sambar', lunch: 'Chole, Rice, Roti', snacks: 'Pav Bhaji', dinner: 'Lauki Kofta, Dal, Roti' },
    Fri: { breakfast: 'Dalia, Banana', lunch: 'Karela, Dal, Rice', snacks: 'Maggi', dinner: 'Chicken Curry / Paneer, Rice' },
    Sat: { breakfast: 'Puri Sabzi', lunch: 'Soyabean Curry, Rice', snacks: 'Vada Pav', dinner: 'Kaddu Sabzi, Khichdi' },
    Sun: { breakfast: 'Chole Bhature', lunch: 'Veg Biryani, Raita', snacks: 'Jalebi', dinner: 'Aloo Gobhi, Dal, Roti' },
  };
  // Dishes students most often skip (from hostel mess surveys and complaints) and ones they like.
  const skipWords = ['lauki', 'tinda', 'karela', 'kaddu', 'parwal', 'soyabean', 'soya', 'kadhi', 'dalia', 'upma', 'mix veg', 'turai', 'arbi', 'boiled'];
  const likeWords = ['paneer', 'chole', 'rajma', 'biryani', 'chicken', 'egg', 'paratha', 'puri', 'pav bhaji', 'bhature', 'maggi', 'jalebi', 'idli'];

  // Craving Radar: sample campus orders in the last hour (fixed demo numbers).
  const radar = [['momos', 42], ['biryani', 58], ['maggi', 37], ['paratha', 29], ['shake', 21], ['rolls', 18]];

  // Past orders of the demo student (for taste memory and the budget planner).
  const history = [
    { day: 2, dish: 'bb0', paid: 252 }, { day: 4, dish: 'mp1', paid: 111 }, { day: 6, dish: 'hkd1', paid: 158 },
    { day: 8, dish: 'mm2', paid: 147 }, { day: 10, dish: 'gkk0', paid: 157 }, { day: 11, dish: 'mp0', paid: 89 },
    { day: 13, dish: 'pg0', paid: 120 }, { day: 15, dish: 'bb3', paid: 236 }, { day: 16, dish: 'ss1', paid: 99 },
    { day: 18, dish: 'nok0', paid: 141 }, { day: 19, dish: 'mm2', paid: 147 }, { day: 21, dish: 'gb0', paid: 193 },
    { day: 22, dish: 'rr1', paid: 160 }, { day: 23, dish: 'mp1', paid: 111 }, { day: 24, dish: 'hkd0', paid: 168 },
  ];

  g.CB_DATA = { restaurants, dishes, messTimes, sampleMess, skipWords, likeWords, radar, history };
})(typeof window !== 'undefined' ? window : globalThis);
