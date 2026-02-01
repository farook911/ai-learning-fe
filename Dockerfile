FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Build not needed for dev, but good practice
# RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "dev"]
