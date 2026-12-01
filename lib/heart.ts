/** Curva do coração, (x² + y² − 1)³ − x²y³ ≤ 0, com (x, y) matemáticos e y para cima. */
export const insideHeart = (x: number, y: number) => (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
