import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Header from './Header';

jest.mock('@/context/CartContext', () => ({
  useCart: () => ({
    isCartOpen: false,
    setIsCartOpen: jest.fn(),
    cartItems: [],
  }),
}));

jest.mock('@/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          neq: () => ({
            order: () => Promise.resolve({ data: [], error: null }),
          }),
        }),
      }),
    }),
  },
}));

jest.mock('@/App', () => ({
  toCategorySlug: (name: string) => name.toLowerCase().replace(/\s+/g, '-'),
}));

jest.mock('@/components/icons', () => ({
  SearchIcon: () => <span>SearchIcon</span>,
  CartIcon: () => <span>CartIcon</span>,
  UserIcon: () => <span>UserIcon</span>,
  CloseIcon: () => <span>CloseIcon</span>,
  BackIcon: () => <span>BackIcon</span>,
  HomeIcon: () => <span>HomeIcon</span>,
  MenuIcon: () => <span>MenuIcon</span>,
}));

const baseProps = {
  onSearchOpen: jest.fn(),
  onSearchClose: jest.fn(),
  searchQuery: '',
  onSearchQueryChange: jest.fn(),
  onAuthOpen: jest.fn(),
  isSearchOpen: false,
  isAuthOpen: false,
};

describe('Header', () => {
  it('renders nomad brand on default route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Header {...baseProps} />
      </MemoryRouter>
    );

    expect(screen.getByText('nomad')).toBeInTheDocument();
  });

  it('hides header on admin route', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Header {...baseProps} />
      </MemoryRouter>
    );

    expect(container.firstChild).toBeNull();
  });

  it('toggles category dropdown and closes on Escape', () => {
    const onHeightChange = jest.fn();

    render(
      <MemoryRouter initialEntries={['/category/outerwear']}>
        <Header
          {...baseProps}
          activeCategoryName="Outerwear"
          activeCategoryCount={4}
          categories={[{ name: 'Outerwear', slug: 'outerwear', count: 4 }]}
          onCategoryMenuHeightChange={onHeightChange}
        />
      </MemoryRouter>
    );

    const toggleBtn = screen.getByRole('button', { name: 'Switch category' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
  });
});
