/**
 * Задача 1. Подбор автомобилей по фильтрам
 */
function filterCars(cars, filters) {
  const ranges = [
    { min: filters.priceMin, max: filters.priceMax },
    { min: filters.yearMin, max: filters.yearMax },
    { min: filters.mileageMin, max: filters.mileageMax },
    { min: filters.powerMin, max: filters.powerMax }
  ];

  for (const r of ranges) {
    if (r.min != null && r.max != null && Number(r.min) > Number(r.max)) {
      return [];
    }
  }

  let result = cars.filter(car => {
    if (filters.brand && car.brand !== filters.brand) return false;
    if (filters.body && car.body !== filters.body) return false;
    if (filters.transmission && car.transmission !== filters.transmission) return false;
    if (filters.drive && car.drive !== filters.drive) return false;

    if (filters.priceMin != null && car.price < Number(filters.priceMin)) return false;
    if (filters.priceMax != null && car.price > Number(filters.priceMax)) return false;
    
    if (filters.yearMin != null && car.year < Number(filters.yearMin)) return false;
    if (filters.yearMax != null && car.year > Number(filters.yearMax)) return false;
    
    if (filters.mileageMin != null && car.mileage < Number(filters.mileageMin)) return false;
    if (filters.mileageMax != null && car.mileage > Number(filters.mileageMax)) return false;
    
    if (filters.powerMin != null && car.power < Number(filters.powerMin)) return false;
    if (filters.powerMax != null && car.power > Number(filters.powerMax)) return false;

    return true;
  });

  if (filters.sort) {
    result.sort((a, b) => {
      switch (filters.sort) {
        case 'price-up':   return a.price - b.price;
        case 'price-down': return b.price - a.price;
        case 'year':       return b.year - a.year;
        case 'mileage':    return a.mileage - b.mileage;
        case 'power':      return b.power - a.power;
        default:           return 0;
      }
    });
  }

  return result;
}

/*
 * Задача 2. Расхождение характеристик в сравнении
 */
function differingSpecKeys(cars, keys) {
  if (cars.length < 2) return [];

  return keys.filter(key => {
    const firstValue = cars[0][key];
    return cars.some(car => !Object.is(car[key], firstValue));
  });
}

console.log('--- Тесты для filterCars ---');
const testCars = [
  { brand: 'Toyota', price: 3100000, year: 2022, body: 'Седан' },
  { brand: 'Lada', price: 1700000, year: 2023, body: 'Седан' }
];
console.log('Пример 1:', filterCars(testCars, { priceMin: 2000000, sort: 'price-up' })); 
console.log('Пример 2:', filterCars(testCars, { priceMin: 5000000, priceMax: 1000000 })); 

console.log('\n--- Тесты для differingSpecKeys ---');
const specCars1 = [{price:3100000, year:2022, body:"Седан"}, {price:1700000, year:2022, body:"Седан"}];
console.log('Пример 1:', differingSpecKeys(specCars1, ["price","year","body"])); 
const specCars2 = [{power:150}, {power:150}];
console.log('Пример 2:', differingSpecKeys(specCars2, ["power"])); 