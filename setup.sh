#!/bin/bash

# CryptoPortfolio Pro - MERN Stack Setup Script
# This script helps set up the development environment

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_header() {
    echo -e "\n${BLUE}=================================${NC}"
    echo -e "${BLUE} CryptoPortfolio Pro - Setup${NC}"
    echo -e "${BLUE}=================================${NC}\n"
}

print_step() {
    echo -e "${YELLOW}➤ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    print_step "Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js (v16+) from https://nodejs.org/"
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 16 ]; then
        print_error "Node.js version 16+ is required. Current version: $(node --version)"
        exit 1
    fi
    
    print_success "Node.js $(node --version) detected"
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm."
        exit 1
    fi
    
    print_success "npm $(npm --version) detected"
    
    # Check MongoDB
    if command -v mongod &> /dev/null; then
        print_success "MongoDB detected"
    else
        print_info "MongoDB not detected locally. You can use MongoDB Atlas cloud service."
    fi
    
    # Check Docker (optional)
    if command -v docker &> /dev/null; then
        print_success "Docker detected"
        DOCKER_AVAILABLE=true
    else
        print_info "Docker not detected. Docker deployment will not be available."
        DOCKER_AVAILABLE=false
    fi
}

# Setup backend
setup_backend() {
    print_step "Setting up backend..."
    
    cd backend
    
    # Install dependencies
    print_info "Installing backend dependencies..."
    npm install
    print_success "Backend dependencies installed"
    
    # Setup environment file
    if [ ! -f .env ]; then
        print_info "Creating backend .env file..."
        cp .env.example .env
        print_success "Backend .env file created from template"
        
        # Generate JWT secret
        JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
        sed -i.bak "s/your-super-secret-jwt-key-change-this-in-production/$JWT_SECRET/" .env
        rm .env.bak
        print_success "JWT secret generated"
        
        print_info "Please review and update the .env file with your configuration"
    else
        print_info "Backend .env file already exists"
    fi
    
    cd ..
    print_success "Backend setup completed"
}

# Setup frontend
setup_frontend() {
    print_step "Setting up frontend..."
    
    cd frontend
    
    # Install dependencies
    print_info "Installing frontend dependencies..."
    npm install
    print_success "Frontend dependencies installed"
    
    # Create .env file if it doesn't exist
    if [ ! -f .env ]; then
        print_info "Creating frontend .env file..."
        cat > .env << EOF
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
EOF
        print_success "Frontend .env file created"
    else
        print_info "Frontend .env file already exists"
    fi
    
    cd ..
    print_success "Frontend setup completed"
}

# Setup with Docker
setup_docker() {
    if [ "$DOCKER_AVAILABLE" = true ]; then
        print_step "Setting up with Docker..."
        
        # Build Docker images
        print_info "Building Docker images..."
        docker-compose build
        print_success "Docker images built"
        
        print_info "Starting services with Docker..."
        docker-compose up -d
        
        # Wait for services to be ready
        print_info "Waiting for services to start..."
        sleep 10
        
        # Check if services are running
        if docker-compose ps | grep -q "Up"; then
            print_success "Services started successfully!"
            print_info "Backend: http://localhost:5000"
            print_info "Frontend: http://localhost:3000"
            print_info "MongoDB: localhost:27017"
        else
            print_error "Some services failed to start. Check logs with: docker-compose logs"
        fi
    else
        print_info "Skipping Docker setup (Docker not available)"
    fi
}

# Seed database
seed_database() {
    print_step "Seeding database with sample data..."
    
    cd backend
    
    if [ -f "node_modules/.bin/nodemon" ]; then
        npm run seed
    else
        print_error "Cannot run seed script. Please install dependencies first."
    fi
    
    cd ..
    print_success "Database seeded successfully"
}

# Main setup function
main() {
    print_header
    
    # Parse arguments
    DOCKER_SETUP=false
    SEED_DATA=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --docker)
                DOCKER_SETUP=true
                shift
                ;;
            --seed)
                SEED_DATA=true
                shift
                ;;
            --help|-h)
                echo "Usage: $0 [options]"
                echo ""
                echo "Options:"
                echo "  --docker    Setup using Docker (requires Docker)"
                echo "  --seed      Seed database with sample data"
                echo "  --help,-h   Show this help message"
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    print_info "Starting CryptoPortfolio Pro setup..."
    
    # Check prerequisites
    check_prerequisites
    
    if [ "$DOCKER_SETUP" = true ]; then
        setup_docker
        
        if [ "$SEED_DATA" = true ]; then
            print_info "Waiting for database to be ready..."
            sleep 5
            seed_database
        fi
        
        print_info "Setup completed with Docker!"
        print_info "Access the application at http://localhost:3000"
        exit 0
    fi
    
    # Manual setup
    setup_backend
    setup_frontend
    
    if [ "$SEED_DATA" = true ]; then
        seed_database
    fi
    
    # Final instructions
    print_success "Setup completed successfully!"
    echo ""
    print_info "Next steps:"
    print_info "1. Start MongoDB (if using local)"
    print_info "2. Review and update configuration files:"
    print_info "   - backend/.env"
    print_info "   - frontend/.env"
    echo ""
    print_info "3. Start the development servers:"
    print_info "   npm run dev"
    echo ""
    print_info "4. Access the application:"
    print_info "   - Frontend: http://localhost:3000"
    print_info "   - Backend API: http://localhost:5000"
    echo ""
    print_info "Demo credentials:"
    print_info "   Username: demo_user"
    print_info "   Password: demo123"
    echo ""
    print_info "For Docker setup: $0 --docker"
    print_info "For sample data: $0 --seed"
    print_info "For help: $0 --help"
}

# Run main function
main "$@"