FROM node:24.8.0-alpine3.22

WORKDIR /app
COPY package.json package-lock.json ./

RUN rm -rf node_modules package-lock.json && npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]