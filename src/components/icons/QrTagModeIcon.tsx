import React from 'react';
​export const QrTagModeIcon: React.FC<React.SVGProps<SVGSVGElement>> = ({
width = 18,
height = 18,
stroke = 'currentColor',
fill = 'none',
strokeWidth = 2,
...props
}) => {
return (
<svg
width={width}
height={height}
viewBox="0 0 24 24"
fill={fill}
stroke={stroke}
strokeWidth={strokeWidth}
strokeLinecap="round"
strokeLinejoin="round"
{...props}
>
<rect x="3" y="3" width="6" height="6" rx="1" />
<rect x="15" y="3" width="6" height="6" rx="1" />
<rect x="3" y="15" width="6" height="6" rx="1" />
<path d="M15 15h2v2h-2z" />
<path d="M19 19h2v2h-2z" />
<path d="M19 15h2" />
<path d="M15 21h2" />
<path d="M6 6h.01" />
<path d="M18 6h.01" />
<path d="M6 18h.01" />
</svg>
);
};
​export default QrTagModeIcon;