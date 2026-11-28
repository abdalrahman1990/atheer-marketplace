import { Body, Controller, Get, Injectable, Module, Param, Patch, Post } from '@nestjs/common';

export interface CreatorPhotoRecord {
  id: string;
  influencerId: string;
  s3Key: string;
  status: 'pending' | 'approved' | 'rejected';
}

@Injectable()
export class ProfilesService {
  private readonly photos = new Map<string, CreatorPhotoRecord[]>();

  submitPhoto(influencerId: string, s3Key: string): CreatorPhotoRecord {
    const record: CreatorPhotoRecord = {
      id: `ph_${Date.now()}`,
      influencerId,
      s3Key,
      status: 'pending', // Must be approved by Support before public listing
    };
    const existing = this.photos.get(influencerId) ?? [];
    this.photos.set(influencerId, [...existing, record]);
    return record;
  }

  moderatePhoto(
    influencerId: string,
    photoId: string,
    status: 'approved' | 'rejected',
  ): CreatorPhotoRecord | undefined {
    const list = this.photos.get(influencerId) ?? [];
    const updated = list.map((p) => (p.id === photoId ? { ...p, status } : p));
    this.photos.set(influencerId, updated);
    return updated.find((p) => p.id === photoId);
  }

  getPublicPhotos(influencerId: string): CreatorPhotoRecord[] {
    return (this.photos.get(influencerId) ?? []).filter((p) => p.status === 'approved');
  }
}

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Post(':influencerId/photos')
  uploadPhoto(
    @Param('influencerId') influencerId: string,
    @Body() body: { s3Key: string },
  ) {
    return this.profilesService.submitPhoto(influencerId, body.s3Key);
  }

  @Patch(':influencerId/photos/:photoId/moderate')
  moderatePhoto(
    @Param('influencerId') influencerId: string,
    @Param('photoId') photoId: string,
    @Body() body: { status: 'approved' | 'rejected' },
  ) {
    return this.profilesService.moderatePhoto(influencerId, photoId, body.status);
  }

  @Get(':influencerId/public-photos')
  listPublicPhotos(@Param('influencerId') influencerId: string) {
    return this.profilesService.getPublicPhotos(influencerId);
  }
}

@Module({
  controllers: [ProfilesController],
  providers: [ProfilesService],
  exports: [ProfilesService],
})
export class ProfilesModule {}
