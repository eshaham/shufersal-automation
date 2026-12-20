import { parsePackSize } from './packSize';

describe('parsePackSize', () => {
  it.each([
    ['2 ליטר', { amount: 2000, unit: 'ml' }],
    ['1.5 ליטר', { amount: 1500, unit: 'ml' }],
    ['500 מ"ל', { amount: 500, unit: 'ml' }],
    ['750 מ״ל', { amount: 750, unit: 'ml' }],
    ['100 מל', { amount: 100, unit: 'ml' }],
    ['1 ק"ג', { amount: 1000, unit: 'g' }],
    ['200 גרם', { amount: 200, unit: 'g' }],
    ['4 * 100 גרם', { amount: 400, unit: 'g' }],
    ['12 יחידות', { amount: 12, unit: 'unit' }],
    ['חלב 3% בקרטון 1 ליטר', { amount: 1000, unit: 'ml' }],
    ['יוגורט עיזים 850 גר', { amount: 850, unit: 'g' }],
    ["במבה 60 גר' אסם", { amount: 60, unit: 'g' }],
    ['טונה 4*160גר', { amount: 640, unit: 'g' }],
    ["חלב תנובה 3% שומן 1 ל' קרטון", { amount: 1000, unit: 'ml' }],
    ['יוגורט ביו עיזים 3.7% 1ל', { amount: 1000, unit: 'ml' }],
    ['מים מינרליים 1.5ל 6 יח', { amount: 1500, unit: 'ml' }],
    ['יוגורט עיזים 750ג דלי', { amount: 750, unit: 'g' }],
    ["קוטג' תנובה 5% שומן 250 ג' בד\"צ", { amount: 250, unit: 'g' }],
    ['מארז מילקי שוקולד שמינייה', { amount: 8, unit: 'unit' }],
    ['רביעיית טונה בשמן', { amount: 4, unit: 'unit' }],
    ['שישיית מים מינרליים 1.5 ליטר', { amount: 9000, unit: 'ml' }],
    ['שלישיית יוגורט 150 גרם', { amount: 450, unit: 'g' }],
    ['מעדן 4*100 גרם רביעייה', { amount: 400, unit: 'g' }],
    ['דנונה פרו 20ג חלבון קינמון 200 גרם', { amount: 200, unit: 'g' }],
    ['משקה 25 גר\' חלבון 350 מ"ל', { amount: 350, unit: 'ml' }],
  ])('reads %s', (description, expected) => {
    expect(parsePackSize(description)).toEqual(expected);
  });

  it('returns nothing when there is no size', () => {
    expect(parsePackSize('מחיר לפי משקל')).toBeUndefined();
    expect(parsePackSize('חלב 3%')).toBeUndefined();
    expect(parsePackSize('3 מלפפונים')).toBeUndefined();
    expect(parsePackSize('2 לחמניות')).toBeUndefined();
    expect(parsePackSize('5 גרעינים')).toBeUndefined();
    expect(parsePackSize('יין שמיניות לבן')).toBeUndefined();
    expect(parsePackSize('פרחי שישי')).toBeUndefined();
    expect(parsePackSize('3 גבינות')).toBeUndefined();
    expect(parsePackSize('דנונה פרו 20ג חלבון קינמון')).toBeUndefined();
    expect(parsePackSize('יוגורט 15 גרם חלבון')).toBeUndefined();
    expect(parsePackSize(null)).toBeUndefined();
  });
});
