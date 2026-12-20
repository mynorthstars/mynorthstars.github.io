tailwind.config = {
    theme: {
      extend: {
        colors: {
          /* sky blue — from the Northstar logo's globe/ocean */
          emerald: {
            50: '#eaf7fd',
            100: '#cceffa',
            200: '#99dff5',
            400: '#29abe2',
            500: '#1f8fc0',
            600: '#146a8e',
            700: '#105a78',
            800: '#12526a',
            900: '#0d3d4f',
          },
          /* deep navy — from the logo's plane/swoosh */
          ocean: {
            50: '#eceefa',
            100: '#ccd0f0',
            400: '#4a55b0',
            500: '#2b3990',
            600: '#232f78',
            700: '#1b2560',
            800: '#141b48',
            900: '#0d1230',
          },
          /* sunset orange — from the logo's island/sun */
          gold: {
            50: '#fff4e6',
            100: '#ffe0b3',
            300: '#ffbf66',
            400: '#f7941d',
            500: '#e07d0a',
            600: '#b86408',
          },
          sand: {
            50: '#fdfbf6',
            100: '#faf6ec',
            200: '#f3ecd9',
          },
          ink: '#132420',
        },
        /* Arabic-first type scale: Tailwind's default line-heights are too
           tight for Arabic script (tall ascenders, deep descenders). */
        fontSize: {
          xs: ['0.75rem', '1.2rem'],
          sm: ['0.875rem', '1.5rem'],
          base: ['1rem', '1.75rem'],
          lg: ['1.125rem', '1.9rem'],
          xl: ['1.25rem', '2.05rem'],
          '2xl': ['1.5rem', '2.3rem'],
          '3xl': ['1.875rem', '2.7rem'],
          '4xl': ['2.25rem', '3.1rem'],
          '5xl': ['3rem', '4rem'],
          '6xl': ['3.75rem', '4.9rem'],
        },
        fontFamily: {
          display: ['Cairo', 'sans-serif'],
          body: ['Tajawal', 'sans-serif'],
        },
        boxShadow: {
          soft: '0 20px 45px -15px rgba(6, 30, 24, 0.25)',
          gold: '0 10px 30px -8px rgba(201, 162, 75, 0.45)',
        },
      }
    }
  }