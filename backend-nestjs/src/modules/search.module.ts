import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';

export interface SearchQueryDto {
  country?: string;
  language?: string;
  category?: string;
  platform?: string;
  maxPriceMinor?: number;
  minFollowers?: number;
  availableDateUtc?: string;
}

@Injectable()
export class SearchService {
  buildFilters(query: SearchQueryDto) {
    return {
      onlyApprovedProfiles: true,
      onlyApprovedPhotos: true,
      country: query.country ?? null,
      language: query.language ?? null,
      category: query.category ?? null,
      platform: query.platform ?? null,
      maxPriceMinor: query.maxPriceMinor ?? null,
      minFollowers: query.minFollowers ?? null,
      availableDateUtc: query.availableDateUtc ?? null,
    };
  }
}

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('creators')
  searchCreators(@Query() query: SearchQueryDto) {
    return {
      appliedFilters: this.searchService.buildFilters(query),
    };
  }
}

@Module({
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
