import { useLayoutEffect, useRef } from 'react';

/**
 * Hiệu ứng trượt khi đổi thứ tự (kỹ thuật FLIP): đo vị trí cũ, để React vẽ vị trí mới,
 * rồi chạy ngược phần tử từ chỗ cũ về chỗ mới. Dùng offsetLeft/offsetTop nên cuộn trang
 * giữa hai lần vẽ không làm sai số đo.
 */
export function useReorderAnimation(ids: string[]) {
  const container = useRef<HTMLUListElement>(null);
  const previous = useRef<{ ids: string[]; spots: Map<string, [number, number]> }>({ ids: [], spots: new Map() });
  const order = ids.join('|');

  useLayoutEffect(() => {
    const elements = [...(container.current?.children ?? [])] as HTMLElement[];
    const spots = new Map(elements.map((element, index) => [ids[index], [element.offsetLeft, element.offsetTop] as [number, number]]));
    const before = previous.current;
    const reordered = before.ids.join('|') !== order && [...before.ids].sort().join('|') === [...ids].sort().join('|');
    if (reordered && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element, index) => {
        const from = before.spots.get(ids[index]);
        const to = spots.get(ids[index])!;
        if (!from || (from[0] === to[0] && from[1] === to[1])) return;
        element.animate(
          [{ transform: `translate(${from[0] - to[0]}px, ${from[1] - to[1]}px)` }, { transform: 'none' }],
          { duration: 200, easing: 'ease-in-out' }
        );
      });
    }
    previous.current = { ids, spots };
  });

  return container;
}
