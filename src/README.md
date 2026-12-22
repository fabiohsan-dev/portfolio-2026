Source for `assets/js`. Build: `npm i three gsap esbuild`, then

    npx esbuild src/site.js src/can.js --bundle "--external:./can.js?v=3" --format=esm --minify --outdir=assets/js
