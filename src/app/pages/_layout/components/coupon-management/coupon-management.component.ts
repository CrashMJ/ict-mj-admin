import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CouponService } from './services/coupon.service';
import { DeleteModelComponent } from '../shared/delete-model/delete-model.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ActivatedRoute } from '@angular/router';
import { environment } from 'src/environments/environment';
import { MatPaginator } from '@angular/material/paginator';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-coupon-management',
  templateUrl: './coupon-management.component.html',
  styleUrls: ['./coupon-management.component.scss']
})
export class CouponManagementComponent implements OnInit {

  couponObj:any;
  scopes = { all: 'Lessons and classes', lessons: 'All lessons', classes: 'All classes', selected: 'Chosen items' };
  p: number = 1;

  displayedColumns: string[] = ['code', 'discount', 'scope', 'student', 'dates', 'used', 'status', 'action'];
  dataSource:any;
  pagination_item_counts = environment.pagination_item_counts;
	pagination_data = { ...environment.pagination_data };

  searchArray:any =[];

  @ViewChild(MatPaginator) paginator: MatPaginator;

  constructor(public couponService: CouponService, private route: ActivatedRoute,private modalService: NgbModal,private cdr: ChangeDetectorRef,private toastr: ToastrService) {
    this.getData([],this.pagination_data.limit,0);
   }

  ngOnInit(): void {

  }

  delete(id:any,name:string){
    const modalRef = this.modalService.open(DeleteModelComponent, { size: 'lg' });
    modalRef.componentInstance.id = id;
    modalRef.componentInstance.type = 'Coupon';
    modalRef.componentInstance.value = name;

    modalRef.result.then(() =>
    this.getData(this.searchArray,this.pagination_data.limit,this.pagination_data.pageIndex * this.pagination_data.limit),
      // this.customerService.fetch(),
      () => { }
    );
  }

  search(key: string, value: any) {
    this.searchArray = [...this.searchArray.filter((item) => !(key in item)), { [key]: value }];
    this.pagination_data.pageIndex = 0;
    this.getData(this.searchArray, this.pagination_data.limit, 0);
  }

  clearFilter(){
    this.searchArray =[];
    this.pagination_data.pageIndex = 0;
    this.getData([],this.pagination_data.limit,0);
  }

  getData(filter:any,limit: number,skip: number){
    this.couponService.getAllCoupon(filter,limit,skip).subscribe((list:any) => {
      this.couponObj = list.data.results;
      this.pagination_data.total = list.data.pagination.total;
      this.dataSource = this.couponObj;

      this.cdr.markForCheck();
    },
    (error) => {
      this.toastr.warning(error?.error?.message || 'Could not load the coupons.', 'Error!');
    })
  }


  pageEvent(event: any) {
		this.pagination_data.limit = event.pageSize;
		this.pagination_data.pageIndex = event.pageIndex;
		this.getData(this.searchArray,event.pageSize,event.pageIndex*event.pageSize);
	}

}
